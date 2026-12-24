import { act, render, renderHook, screen } from "@testing-library/react";
import { StrictMode, useRef } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { setReducedMotion, triggerIntersection } from "../../test/observers.js";
import {
  type ChartMotion,
  type ChartValues,
  type UseChartMotionOptions,
  useChartMotion,
} from "./use-chart-motion.js";

const days = ["Mon", "Tue", "Wed"];

interface ProbeProps extends Partial<Omit<UseChartMotionOptions, "ref">> {
  values: ChartValues;
  /** Hears of every render. */
  onDraw?: (motion: ChartMotion) => void;
  empty?: boolean;
}

function Probe({ values, onDraw, empty = false, ...options }: ProbeProps) {
  const ref = useRef<HTMLDivElement>(null);
  // Read out of the rows again at every render, as charts do.
  const read = values.map((line) => [...line]);
  const motion = useChartMotion(read, { ref, series: ["sales"], keys: days, ...options });
  onDraw?.(motion);
  return (
    <>
      <output>{JSON.stringify(motion.values)}</output>
      <p data-testid="reveal">{motion.reveal}</p>
      {empty ? null : <div ref={ref} data-testid="plot" />}
    </>
  );
}

const drawn = () => JSON.parse(document.querySelector("output")?.textContent ?? "") as ChartValues;
const reveal = () => Number(screen.getByTestId("reveal").textContent);
/** Lets time pass a frame at a time, and React render after each, as in a browser. */
const wait = (ms: number) => {
  for (let i = 0; i < Math.ceil(ms / 16); i++) act(() => vi.advanceTimersByTime(16));
};
const seen = (on = true) => act(() => triggerIntersection(screen.getByTestId("plot"), on));
const hide = (hidden: boolean) =>
  act(() => {
    vi.spyOn(document, "visibilityState", "get").mockReturnValue(hidden ? "hidden" : "visible");
    document.dispatchEvent(new Event("visibilitychange"));
  });

/** What must not compile. Never called: the typecheck reads it, and fails where an error is missing. */
export function Mistakes() {
  const ref = useRef<HTMLDivElement>(null);
  // @ts-expect-error an entrance needs the element it waits for
  useChartMotion([[1]], { series: ["a"], keys: ["Mon"] });
  // @ts-expect-error one list for each series, not one list
  useChartMotion([1, 2], { ref, series: ["a"], keys: ["Mon", "Tue"] });
  // @ts-expect-error no such way to move
  useChartMotion([[1]], { ref, series: ["a"], keys: ["Mon"], animate: "bounce" });
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("a change", () => {
  it("draws the first values at once", () => {
    render(<Probe values={[[1, 2, 3]]} />);
    expect(drawn()).toEqual([[1, 2, 3]]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("passes through values in between, faster first, and ends on the new ones", () => {
    const { rerender } = render(<Probe values={[[0, 100, 5]]} />);
    rerender(<Probe values={[[100, 0, 5]]} />);
    expect(drawn()).toEqual([[0, 100, 5]]);
    wait(120);
    const [up, down, same] = drawn()[0] as number[];
    expect(up).toBeGreaterThan(60);
    expect(up).toBeLessThan(100);
    expect((up as number) + (down as number)).toBeCloseTo(100, 9);
    expect(same).toBe(5);
    wait(120);
    expect(drawn()).toEqual([[100, 0, 5]]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("never draws the new values before it sets out", () => {
    const onDraw = vi.fn();
    const { rerender } = render(<Probe values={[[0, 0, 0]]} onDraw={onDraw} />);
    onDraw.mockClear();
    rerender(<Probe values={[[10, 10, 10]]} onDraw={onDraw} />);
    for (const [motion] of onDraw.mock.calls) expect(motion.values).toEqual([[0, 0, 0]]);
  });

  it("takes as long as it is told, however few frames there are", () => {
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
      setTimeout(() => callback(performance.now()), 150),
    );
    vi.stubGlobal("cancelAnimationFrame", (id: number) => clearTimeout(id));
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });
    const { rerender } = render(<Probe values={[[0, 0, 0]]} duration={300} />);
    rerender(<Probe values={[[8, 8, 8]]} duration={300} />);
    act(() => vi.advanceTimersByTime(300));
    expect(drawn()).toEqual([[7, 7, 7]]);
    act(() => vi.advanceTimersByTime(150));
    expect(drawn()).toEqual([[8, 8, 8]]);
  });

  it("sets out from what is on screen when another comes in the middle", () => {
    const { rerender } = render(<Probe values={[[0, 0, 0]]} />);
    rerender(<Probe values={[[100, 100, 100]]} />);
    wait(80);
    const middle = drawn();
    expect(middle[0]?.[0]).toBeGreaterThan(10);
    expect(middle[0]?.[0]).toBeLessThan(100);
    rerender(<Probe values={[[-50, 100, 100]]} />);
    expect(drawn()).toEqual(middle);
    wait(16 * 3);
    expect(drawn()[0]?.[0]).toBeLessThan(middle[0]?.[0] as number);
    wait(240);
    expect(drawn()).toEqual([[-50, 100, 100]]);
  });

  it("isn't started again by a render with the same numbers", () => {
    const { rerender } = render(<Probe values={[[0, 0, 0]]} />);
    rerender(<Probe values={[[100, 100, 100]]} />);
    for (let i = 0; i < 15; i++) {
      wait(16);
      rerender(<Probe values={[[100, 100, 100]]} />);
    }
    expect(drawn()).toEqual([[100, 100, 100]]);
  });

  it("follows rows by their key, and swaps rows that come or go at once", () => {
    const { rerender } = render(<Probe values={[[10, 20, 30]]} />);
    // The days moved on by one, so nothing is another number.
    rerender(<Probe values={[[20, 30, 40]]} keys={["Tue", "Wed", "Thu"]} />);
    expect(drawn()).toEqual([[20, 30, 40]]);
    expect(vi.getTimerCount()).toBe(0);
    // Wednesday changed, Friday is new.
    rerender(<Probe values={[[90, 50]]} keys={["Wed", "Fri"]} />);
    expect(drawn()).toEqual([[30, 50]]);
    wait(240);
    expect(drawn()).toEqual([[90, 50]]);
    rerender(<Probe values={[[1, 2]]} keys={["a", "b"]} />);
    expect(drawn()).toEqual([[1, 2]]);
  });

  it("follows series by their key", () => {
    const two = { series: ["sales", "costs"], keys: ["Mon"] };
    const { rerender } = render(<Probe values={[[10], [500]]} {...two} />);
    rerender(<Probe values={[[500]]} series={["costs"]} keys={["Mon"]} />);
    expect(drawn()).toEqual([[500]]);
    rerender(<Probe values={[[10], [600]]} {...two} />);
    expect(drawn()).toEqual([[10], [500]]);
  });

  it("swaps rows whose key says nothing about which is which", () => {
    const { rerender } = render(<Probe values={[[1, 2, 3]]} keys={["a", "a", "b"]} />);
    rerender(<Probe values={[[5, 6, 7]]} keys={["b", "a", "a"]} />);
    expect(drawn()).toEqual([[3, 6, 7]]);
    wait(240);
    // The same keys in the same order are the same rows, also with one twice.
    rerender(<Probe values={[[5, 8, 7]]} keys={["b", "a", "a"]} />);
    expect(drawn()).toEqual([[5, 6, 7]]);
  });

  it("shows a value that was missing at once, and one that goes missing is gone at once", () => {
    const { rerender } = render(<Probe values={[[null, 20, 0]]} />);
    rerender(<Probe values={[[10, null, 100]]} />);
    expect(drawn()).toEqual([[10, null, 0]]);
    wait(100);
    expect(drawn()[0]?.slice(0, 2)).toEqual([10, null]);
    wait(140);
    expect(drawn()).toEqual([[10, null, 100]]);
  });

  it("holds out with numbers at their limits", () => {
    const onDraw = vi.fn();
    const { MAX_VALUE, MIN_VALUE } = Number;
    const { rerender } = render(<Probe values={[[-MAX_VALUE, 0, 1]]} onDraw={onDraw} />);
    rerender(<Probe values={[[MAX_VALUE, MIN_VALUE, -1e-300]]} onDraw={onDraw} />);
    wait(240);
    for (const [motion] of onDraw.mock.calls)
      for (const value of motion.values[0]) expect(value).toSatisfy(Number.isFinite);
    expect(onDraw.mock.lastCall?.[0].values).toEqual([[MAX_VALUE, MIN_VALUE, -1e-300]]);
  });

  it("neither moves nor renders for ever with NaN and Infinity", () => {
    const { rerender } = render(<Probe values={[[Number.NaN, 1, 2]]} />);
    rerender(<Probe values={[[Number.NaN, Number.POSITIVE_INFINITY, 2]]} />);
    expect(vi.getTimerCount()).toBe(0);
    rerender(<Probe values={[[5, 6, 2]]} />);
    expect(drawn()).toEqual([[5, 6, 2]]);
  });

  it("goes to nothing and back at once", () => {
    const { rerender } = render(<Probe values={[[1, 2, 3]]} />);
    rerender(<Probe values={[]} series={[]} keys={[]} />);
    expect(drawn()).toEqual([]);
    rerender(<Probe values={[[4, 5, 6]]} />);
    expect(drawn()).toEqual([[4, 5, 6]]);
  });

  it.each([
    ["animate is none", { animate: "none" as const }],
    ["the duration is 0", { duration: 0 }],
    ["the duration is no number", { duration: Number.NaN }],
    ["the duration has no end", { duration: Number.POSITIVE_INFINITY }],
  ])("is there at once when %s", (_, options) => {
    const { rerender } = render(<Probe values={[[1, 2, 3]]} {...options} />);
    rerender(<Probe values={[[4, 5, 6]]} {...options} />);
    expect(drawn()).toEqual([[4, 5, 6]]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("is there at once with reduced motion, also when that is asked for in the middle", () => {
    const { rerender } = render(<Probe values={[[0, 0, 0]]} />);
    rerender(<Probe values={[[9, 9, 9]]} />);
    wait(32);
    act(() => setReducedMotion(true));
    expect(drawn()).toEqual([[9, 9, 9]]);
    expect(vi.getTimerCount()).toBe(0);
    rerender(<Probe values={[[1, 1, 1]]} />);
    expect(drawn()).toEqual([[1, 1, 1]]);
    act(() => setReducedMotion(false));
    expect(drawn()).toEqual([[1, 1, 1]]);
    rerender(<Probe values={[[2, 2, 2]]} />);
    expect(drawn()).toEqual([[1, 1, 1]]);
  });

  it("ends at once in a hidden tab, and doesn't replay when the tab is back", () => {
    const { rerender } = render(<Probe values={[[0, 0, 0]]} />);
    rerender(<Probe values={[[9, 9, 9]]} />);
    wait(32);
    hide(true);
    expect(drawn()).toEqual([[9, 9, 9]]);
    rerender(<Probe values={[[4, 4, 4]]} />);
    hide(false);
    expect(drawn()).toEqual([[4, 4, 4]]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("moves 1,000 marks and no more", () => {
    const many = (count: number, value: number) => ({
      values: [Array.from({ length: count }, () => value)],
      keys: Array.from({ length: count }, (_, i) => String(i)),
    });
    const { rerender } = render(<Probe {...many(1000, 1)} />);
    rerender(<Probe {...many(1000, 2)} />);
    expect(drawn()[0]?.[999]).toBe(1);
    rerender(<Probe {...many(1001, 3)} />);
    expect(drawn()[0]?.[999]).toBe(3);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("hands on the caller's own array while nothing moves", () => {
    const values = [[1, 2, 3]];
    const { result, rerender } = renderHook(
      ({ values }) =>
        useChartMotion(values, { ref: { current: null }, series: ["sales"], keys: days }),
      { initialProps: { values } },
    );
    expect(result.current.values).toBe(values);
    const next = [[4, 5, 6]];
    rerender({ values: next });
    wait(240);
    expect(result.current.values).toBe(next);
  });

  it("leaves no frame behind", () => {
    const { rerender, unmount } = render(<Probe values={[[0, 0, 0]]} />);
    rerender(<Probe values={[[9, 9, 9]]} />);
    wait(32);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("works in StrictMode", () => {
    const { rerender } = render(<Probe values={[[0, 0, 0]]} />, { wrapper: StrictMode });
    rerender(<Probe values={[[9, 9, 9]]} />);
    expect(drawn()).toEqual([[0, 0, 0]]);
    wait(240);
    expect(drawn()).toEqual([[9, 9, 9]]);
  });

  it("costs 100,000 marks, which never move, a few milliseconds", () => {
    const keys = Array.from({ length: 10_000 }, (_, i) => String(i));
    const make = (from: number) =>
      Array.from({ length: 10 }, () => Array.from({ length: 10_000 }, (_, i) => from + i));
    const options = { ref: { current: null }, series: keys.slice(0, 10), keys };
    const { rerender } = renderHook(({ values }) => useChartMotion(values, options), {
      initialProps: { values: make(0) },
    });
    let best = Number.POSITIVE_INFINITY;
    for (let run = 1; run < 6; run++) {
      const values = make(run);
      vi.useRealTimers();
      const start = performance.now();
      rerender({ values });
      best = Math.min(best, performance.now() - start);
    }
    expect(best).toBeLessThan(50);
  });
});

describe("the entrance", () => {
  const values = [[1, 2, 3]];

  it("is left out unless it is asked for", () => {
    render(<Probe values={values} />);
    expect(reveal()).toBe(1);
    seen();
    wait(100);
    expect(reveal()).toBe(1);
  });

  it("opens from nothing once the chart is seen, in half a second, and never again", () => {
    render(<Probe values={values} animate="enter" />);
    expect(reveal()).toBe(0);
    wait(1000);
    expect(reveal()).toBe(0);
    seen();
    wait(200);
    const middle = reveal();
    expect(middle).toBeGreaterThan(0.4);
    expect(middle).toBeLessThan(1);
    wait(340);
    expect(reveal()).toBe(1);
    seen(false);
    seen();
    wait(32);
    expect(reveal()).toBe(1);
  });

  it("goes on to the end when the chart is scrolled away in the middle", () => {
    render(<Probe values={values} animate="enter" />);
    seen();
    wait(100);
    seen(false);
    wait(440);
    expect(reveal()).toBe(1);
  });

  it("waits for a plot that comes later than the chart", () => {
    const { rerender } = render(<Probe values={[]} series={[]} animate="enter" empty />);
    wait(600);
    rerender(<Probe values={values} animate="enter" />);
    expect(reveal()).toBe(0);
    seen();
    wait(540);
    expect(reveal()).toBe(1);
  });

  it("is skipped with reduced motion, in a hidden tab and with too many marks", () => {
    setReducedMotion(true);
    const { unmount } = render(<Probe values={values} animate="enter" />);
    expect(reveal()).toBe(1);
    act(() => setReducedMotion(false));
    expect(reveal()).toBe(1);
    unmount();

    hide(true);
    const hidden = render(<Probe values={values} animate="enter" />);
    expect(reveal()).toBe(1);
    hide(false);
    expect(reveal()).toBe(1);
    hidden.unmount();

    const keys = Array.from({ length: 1001 }, (_, i) => String(i));
    render(<Probe values={[keys.map(Number)]} keys={keys} animate="enter" />);
    expect(reveal()).toBe(1);
  });

  it("is finished on paper, also in a chart that nobody has scrolled to", () => {
    render(<Probe values={values} animate="enter" />);
    expect(reveal()).toBe(0);
    // Not in act: the page is taken as soon as the event is over.
    window.dispatchEvent(new Event("beforeprint"));
    expect(reveal()).toBe(1);
  });

  it("plays without IntersectionObserver", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });
    render(<Probe values={values} animate="enter" />);
    wait(540);
    expect(reveal()).toBe(1);
  });

  describe("of a chart that a server sent", () => {
    const page = <Probe values={values} animate="enter" />;
    const hydrate = (top: number) => {
      const error = vi.spyOn(console, "error").mockImplementation(() => {});
      const host = document.createElement("div");
      host.innerHTML = renderToString(page);
      document.body.append(host);
      expect(reveal()).toBe(1);
      expect(drawn()).toEqual(values);
      vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
        new DOMRect(0, top, 300, 200),
      );
      let root: Root | undefined;
      act(() => {
        root = hydrateRoot(host, page);
      });
      onTestFinished(() => {
        act(() => root?.unmount());
        host.remove();
      });
      expect(error).not.toHaveBeenCalled();
    };

    it("doesn't take away what somebody sees already", () => {
      hydrate(100);
      expect(reveal()).toBe(1);
      seen();
      wait(100);
      expect(reveal()).toBe(1);
    });

    it("plays below the fold, when it is scrolled to", () => {
      hydrate(5000);
      expect(reveal()).toBe(0);
      seen();
      wait(540);
      expect(reveal()).toBe(1);
    });
  });
});

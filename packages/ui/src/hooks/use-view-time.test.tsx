import { act, render, screen } from "@testing-library/react";
import { StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MockIntersectionObserver, triggerIntersection } from "../../test/observers.js";
import { type UseViewTimeOptions, useViewTime } from "./use-view-time.js";

function Probe({ options }: { options?: UseViewTimeOptions }) {
  const ref = useRef<HTMLDivElement>(null);
  const seconds = useViewTime(ref, options);
  return (
    <div ref={ref} data-testid="el">
      {seconds}
    </div>
  );
}

const onlyObserver = () => [...MockIntersectionObserver.instances][0] as MockIntersectionObserver;

/** Says that `ratio` of an element `height` px high is seen in a window 100 px high. */
function see(ratio: number, height = 100): void {
  const observer = onlyObserver();
  const entry = {
    target: screen.getByTestId("el"),
    isIntersecting: ratio > 0,
    intersectionRatio: ratio,
    boundingClientRect: new DOMRect(0, 0, 50, height),
    intersectionRect: new DOMRect(0, 0, 50, ratio * height),
    rootBounds: new DOMRect(0, 0, 200, 100),
    time: 0,
  };
  act(() => observer.callback([entry], observer));
}

function hide(hidden: boolean): void {
  Object.defineProperty(document, "visibilityState", {
    value: hidden ? "hidden" : "visible",
    configurable: true,
    writable: true,
  });
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  hide(false);
  vi.useRealTimers();
});

describe("useViewTime", () => {
  it("counts only while the element is on screen", () => {
    render(<Probe />);
    const el = screen.getByTestId("el");
    act(() => triggerIntersection(el, true));
    act(() => vi.advanceTimersByTime(2500));
    expect(el).toHaveTextContent("2");
    act(() => triggerIntersection(el, false));
    act(() => vi.advanceTimersByTime(2500));
    expect(el).toHaveTextContent("2");
    act(() => triggerIntersection(el, true));
    act(() => vi.advanceTimersByTime(1499));
    expect(el).toHaveTextContent("3");
    // Half a second of before and one and a half of now are two.
    act(() => vi.advanceTimersByTime(1));
    expect(el).toHaveTextContent("4");
  });

  it("leaves no second out when the clock rings a moment early", () => {
    const clock = performance.now.bind(performance);
    const start = clock();
    const now = vi.spyOn(performance, "now");
    now.mockImplementation(() => (clock() - start === 1000 ? clock() - 0.6 : clock()));
    render(<Probe />);
    const el = screen.getByTestId("el");
    act(() => triggerIntersection(el, true));
    const drawn = new Set<string | null>();
    for (let step = 0; step < 45; step++) {
      act(() => vi.advanceTimersByTime(100));
      drawn.add(el.textContent);
    }
    expect([...drawn]).toEqual(["0", "1", "2", "3", "4"]);
    now.mockRestore();
  });

  it("counts an element taller than the window when it fills half of it", () => {
    render(<Probe />);
    const el = screen.getByTestId("el");
    // 40px of a 1000px element in a window 100px high: less than half of the window.
    see(0.04, 1000);
    act(() => vi.advanceTimersByTime(1000));
    expect(el).toHaveTextContent("0");
    // 60px of it: more than half of the window.
    see(0.06, 1000);
    act(() => vi.advanceTimersByTime(1000));
    expect(el).toHaveTextContent("1");
  });

  it("stops in a hidden tab and goes on when the tab is shown again", () => {
    render(<Probe />);
    const el = screen.getByTestId("el");
    act(() => triggerIntersection(el, true));
    act(() => vi.advanceTimersByTime(2000));
    expect(el).toHaveTextContent("2");
    hide(true);
    act(() => vi.advanceTimersByTime(3000));
    expect(el).toHaveTextContent("2");
    hide(false);
    act(() => vi.advanceTimersByTime(1000));
    expect(el).toHaveTextContent("3");
  });

  it("stops when nobody does anything, and goes on after a move", () => {
    render(<Probe options={{ idleAfter: 1000 }} />);
    const el = screen.getByTestId("el");
    act(() => triggerIntersection(el, true));
    act(() => vi.advanceTimersByTime(1000));
    expect(el).toHaveTextContent("1");
    act(() => vi.advanceTimersByTime(2000));
    expect(el).toHaveTextContent("1");
    act(() => {
      window.dispatchEvent(new Event("keydown"));
    });
    act(() => vi.advanceTimersByTime(2000));
    expect(el).toHaveTextContent("3");
  });

  it("takes a new idleAfter at once", () => {
    const { rerender } = render(<Probe options={{ idleAfter: 30000 }} />);
    const el = screen.getByTestId("el");
    act(() => triggerIntersection(el, true));
    act(() => vi.advanceTimersByTime(1000));
    rerender(<Probe options={{ idleAfter: 500 }} />);
    act(() => vi.advanceTimersByTime(1000));
    expect(el).toHaveTextContent("1");
    act(() => vi.advanceTimersByTime(1000));
    expect(el).toHaveTextContent("1");
  });

  it("counts at most two seconds for the time in which the computer slept", () => {
    const now = vi.spyOn(performance, "now").mockReturnValue(0);
    render(<Probe />);
    const el = screen.getByTestId("el");
    act(() => triggerIntersection(el, true));
    now.mockReturnValue(3_600_000);
    act(() => vi.advanceTimersByTime(1000));
    expect(el).toHaveTextContent("2");
    now.mockRestore();
  });

  it("tells all the time so far, exactly, each time the looking ends", () => {
    const onTime = vi.fn();
    const { unmount } = render(<Probe options={{ onTime }} />);
    const el = screen.getByTestId("el");
    act(() => triggerIntersection(el, true));
    act(() => vi.advanceTimersByTime(2500));
    expect(onTime).not.toHaveBeenCalled();
    hide(true);
    expect(onTime.mock.calls).toEqual([[2500]]);

    // While nobody looks nothing is told, whatever else ends.
    act(() => triggerIntersection(el, false));
    act(() => vi.advanceTimersByTime(5000));
    expect(onTime).toHaveBeenCalledTimes(1);

    hide(false);
    act(() => triggerIntersection(el, true));
    act(() => vi.advanceTimersByTime(1000));
    act(() => triggerIntersection(el, false));
    expect(onTime).toHaveBeenLastCalledWith(3500);

    act(() => triggerIntersection(el, true));
    act(() => vi.advanceTimersByTime(250));
    unmount();
    expect(onTime).toHaveBeenLastCalledWith(3750);
    expect(onTime).toHaveBeenCalledTimes(3);
  });

  it("keeps the page when onTime throws, as when a blocker has taken the statistics away", () => {
    const report = vi.fn();
    vi.stubGlobal("reportError", report);
    const error = new Error("ours");
    const onTime = () => {
      throw error;
    };
    const { unmount } = render(<Probe options={{ onTime }} />);
    const el = screen.getByTestId("el");
    act(() => triggerIntersection(el, true));
    act(() => vi.advanceTimersByTime(1000));
    act(() => triggerIntersection(el, false));
    expect(report.mock.calls).toEqual([[error]]);
    act(() => triggerIntersection(el, true));
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByTestId("el")).toHaveTextContent("2");
    unmount();
    vi.unstubAllGlobals();
  });

  it("is 0 on a server, and touches nothing of the browser", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    try {
      expect(renderToString(<Probe />)).toContain(">0<");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("takes its observer, its listeners and its timer away", () => {
    const disconnect = vi.spyOn(MockIntersectionObserver.prototype, "disconnect");
    const { unmount } = render(<Probe />);
    expect(MockIntersectionObserver.instances.size).toBe(1);
    unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(MockIntersectionObserver.instances.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
    // An answer that comes later changes nothing.
    act(() => {
      window.dispatchEvent(new Event("keydown"));
    });
    disconnect.mockRestore();
  });

  it("counts once under StrictMode", () => {
    render(<Probe />, { wrapper: StrictMode });
    const el = screen.getByTestId("el");
    act(() => triggerIntersection(el, true));
    act(() => vi.advanceTimersByTime(2000));
    expect(el).toHaveTextContent("2");
  });
});

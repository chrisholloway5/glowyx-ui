import { act, renderHook } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type UseThrottledCallbackOptions,
  useThrottledCallback,
} from "./use-throttled-callback.js";

interface Props extends UseThrottledCallbackOptions {
  interval?: number | "frame";
  name?: string;
}

/** The hook, with what it ran. The options are another object in every render. */
function start(initialProps: Props = {}) {
  const ran: string[] = [];
  const hook = renderHook(
    ({ interval = 100, name = "one", ...options }: Props) =>
      useThrottledCallback((text: string) => void ran.push(`${name} ${text}`), interval, options),
    { initialProps, wrapper: StrictMode },
  );
  return { ...hook, ran };
}

const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));

function setVisibility(state: DocumentVisibilityState): void {
  Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
}

describe("useThrottledCallback", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(document, "visibilityState");
  });

  it("runs at once, then once in each interval, and the last call arrives", () => {
    const { result, rerender, ran } = start();
    for (let ms = 0; ms < 250; ms += 10) {
      result.current(String(ms));
      rerender({});
      pass(10);
    }
    expect(ran).toEqual(["one 0", "one 90", "one 190"]);
    pass(100);
    expect(ran.at(-1)).toBe("one 240");
    expect(ran).toHaveLength(4);
  });

  it("runs once for a single call, with any edges", () => {
    for (const edges of [{}, { leading: false }, { trailing: false }]) {
      const { result, ran } = start(edges);
      result.current("a");
      pass(1000);
      expect(ran).toEqual(["one a"]);
    }
  });

  it("runs the newest callback, and keeps its identity", () => {
    const { result, rerender, ran } = start();
    const first = result.current;
    first("a");
    first("b");
    rerender({ name: "two" });
    pass(100);
    expect(ran).toEqual(["one a", "two b"]);
    rerender({ interval: "frame" });
    expect(result.current).toBe(first);
  });

  it("holds back although the interval changes with every run", () => {
    const { result } = renderHook(() => {
      const [runs, setRuns] = useState(0);
      return { runs, call: useThrottledCallback(() => setRuns(runs + 1), 100 + runs) };
    });
    for (let call = 0; call < 5; call += 1) act(() => result.current.call());
    expect(result.current.runs).toBe(1);
    pass(150);
    expect(result.current.runs).toBe(2);
  });

  it("still runs on the way when the interval changes with each call", () => {
    const { result, rerender, ran } = start();
    for (let call = 0; call < 20; call += 1) {
      result.current(String(call));
      rerender({ interval: 100 + call });
      pass(20);
    }
    // 400 ms of calls: the first one, and one about every 120 ms.
    expect(ran.length).toBeGreaterThanOrEqual(3);
    expect(ran.length).toBeLessThanOrEqual(5);
  });

  it("runs once a frame", () => {
    const { result, ran } = start({ interval: "frame" });
    for (const text of ["a", "b", "c"]) result.current(text);
    expect(ran).toEqual(["one a"]);
    pass(16);
    expect(ran).toEqual(["one a", "one c"]);
  });

  it("holds nothing back in a hidden page that draws no frames", () => {
    const { result, ran } = start({ interval: "frame" });
    result.current("a");
    result.current("b");
    act(() => setVisibility("hidden"));
    expect(ran).toEqual(["one a", "one b"]);
    result.current("c");
    result.current("d");
    expect(ran).toEqual(["one a", "one b", "one c", "one d"]);
  });

  it("keeps an interval in a hidden page, and flushes only if asked to", () => {
    const plain = start();
    const flush = start({ onUnmount: "flush" });
    for (const { result } of [plain, flush]) {
      result.current("a");
      result.current("b");
    }
    act(() => setVisibility("hidden"));
    expect(plain.ran).toEqual(["one a"]);
    expect(flush.ran).toEqual(["one a", "one b"]);
  });

  it("runs nothing after unmount, and leaves no timer", () => {
    for (const interval of [100, "frame"] as const) {
      const { result, unmount, ran } = start({ interval });
      result.current("a");
      result.current("b");
      unmount();
      expect(vi.getTimerCount()).toBe(0);
      result.current("c");
      pass(1000);
      expect(ran).toEqual(["one a"]);
    }
  });
});

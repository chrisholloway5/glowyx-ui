import { act, renderHook } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseIntervalOptions, useInterval } from "./use-interval.js";

interface Props extends UseIntervalOptions {
  call: () => unknown;
  delay: number | null;
}

const start = (initialProps: Props) =>
  renderHook(({ call, delay, ...options }: Props) => useInterval(call, delay, options), {
    initialProps,
    wrapper: StrictMode,
  });
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

function setVisibility(state: DocumentVisibilityState): void {
  Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
}

describe("useInterval", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    Reflect.deleteProperty(document, "visibilityState");
  });

  it("runs the newest callback without starting anew", async () => {
    const { result } = renderHook(() => {
      const [count, setCount] = useState(0);
      const [, render] = useState(0);
      useInterval(() => setCount(count + 1), 1000);
      return { count, render };
    });
    for (let ms = 0; ms < 3000; ms += 100) {
      act(() => result.current.render(ms));
      await pass(100);
    }
    expect(result.current.count).toBe(3);
  });

  it("stops for null, and starts anew for a number", async () => {
    const call = vi.fn();
    const { rerender } = start({ call, delay: 1000 });
    await pass(900);
    rerender({ call, delay: null });
    expect(vi.getTimerCount()).toBe(0);
    await pass(5000);
    expect(call).not.toHaveBeenCalled();
    rerender({ call, delay: 1000 });
    await pass(999);
    expect(call).not.toHaveBeenCalled();
    await pass(1);
    expect(call).toHaveBeenCalledTimes(1);
  });

  it("calls at the start with immediate, once in StrictMode, and not for another delay", async () => {
    const call = vi.fn();
    const { rerender } = start({ call, delay: 1000, immediate: true });
    await pass(0);
    expect(call).toHaveBeenCalledTimes(1);
    await pass(500);
    rerender({ call, delay: 2000, immediate: true });
    await pass(1999);
    expect(call).toHaveBeenCalledTimes(1);
    await pass(1);
    expect(call).toHaveBeenCalledTimes(2);
    rerender({ call, delay: null, immediate: true });
    rerender({ call, delay: 2000, immediate: true });
    await pass(0);
    expect(call).toHaveBeenCalledTimes(3);
  });

  it("counts from start to start, and from the end of a promise that takes longer", async () => {
    let takes = 400;
    const starts: number[] = [];
    const zero = performance.now();
    start({
      call: () => {
        starts.push(performance.now() - zero);
        return new Promise((resolve) => setTimeout(resolve, takes));
      },
      delay: 1000,
    });
    await pass(2100);
    takes = 2500;
    await pass(5500);
    expect(starts).toEqual([1000, 2000, 3000, 6500]);
  });

  it("doesn't overlap a call that is still open when it is started again", async () => {
    let open = 0;
    let most = 0;
    let calls = 0;
    const call = async () => {
      calls += 1;
      open += 1;
      most = Math.max(most, open);
      await new Promise((resolve) => setTimeout(resolve, 3000));
      open -= 1;
    };
    const { rerender } = start({ call, delay: 1000, immediate: true });
    await pass(10);
    rerender({ call, delay: null, immediate: true });
    rerender({ call, delay: 1000, immediate: true });
    await pass(2900);
    expect(calls).toBe(1);
    await pass(100);
    expect(calls).toBe(2);
    expect(most).toBe(1);
  });

  it("goes on after a promise that fails, and doesn't swallow the error", async () => {
    const heard = vi.fn();
    process.on("unhandledRejection", heard);
    const call = vi.fn(() => Promise.reject(new Error("offline")));
    start({ call, delay: 1000 });
    await pass(2000);
    vi.useRealTimers();
    await new Promise((resolve) => setTimeout(resolve));
    process.off("unhandledRejection", heard);
    expect(call).toHaveBeenCalledTimes(2);
    expect(heard).toHaveBeenCalledTimes(2);
  });

  it("goes on after a callback that throws", async () => {
    const call = vi.fn(() => {
      throw new Error("broken");
    });
    start({ call, delay: 1000 });
    expect(() => vi.advanceTimersByTime(1000)).toThrow("broken");
    expect(() => vi.advanceTimersByTime(1000)).toThrow("broken");
    expect(call).toHaveBeenCalledTimes(2);
  });

  it("makes up a missed turn once when the page is shown again", async () => {
    const call = vi.fn();
    start({ call, delay: 1000, whenHidden: "pause" });
    await pass(400);
    setVisibility("hidden");
    expect(vi.getTimerCount()).toBe(0);
    await pass(300);
    setVisibility("visible");
    await pass(299);
    expect(call).not.toHaveBeenCalled();
    await pass(1);
    expect(call).toHaveBeenCalledTimes(1);
    setVisibility("hidden");
    await pass(10_000);
    expect(call).toHaveBeenCalledTimes(1);
    setVisibility("visible");
    await pass(0);
    expect(call).toHaveBeenCalledTimes(2);
    await pass(999);
    expect(call).toHaveBeenCalledTimes(2);
  });

  it("goes on in a hidden page by default", async () => {
    const call = vi.fn();
    start({ call, delay: 1000 });
    setVisibility("hidden");
    await pass(3000);
    expect(call).toHaveBeenCalledTimes(3);
  });

  it.each([0, -5, Number.NaN])("stands still for %s, and says so", async (delay) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const call = vi.fn();
    start({ call, delay, immediate: true });
    await pass(1000);
    expect(call).not.toHaveBeenCalled();
    expect(warn.mock.calls[0]?.[0]).toContain(`a delay of ${delay}`);
  });

  it("doesn't turn a very long delay into none", async () => {
    const call = vi.fn();
    start({ call, delay: 2 ** 40 });
    await pass(60_000);
    expect(call).not.toHaveBeenCalled();
  });

  it("leaves nothing after unmount, not even when a promise ends late", async () => {
    let end = () => {};
    const call = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          end = resolve;
        }),
    );
    const { unmount } = start({ call, delay: 1000, whenHidden: "pause" });
    await pass(1000);
    unmount();
    end();
    await pass(5000);
    setVisibility("visible");
    expect(vi.getTimerCount()).toBe(0);
    expect(call).toHaveBeenCalledTimes(1);
  });
});

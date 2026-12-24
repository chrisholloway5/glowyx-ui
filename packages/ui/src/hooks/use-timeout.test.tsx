import { act, renderHook } from "@testing-library/react";
import { StrictMode, useLayoutEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useTimeout } from "./use-timeout.js";

const DAY = 86_400_000;

function setup(delay: number | null, callback = vi.fn()) {
  const hook = renderHook(
    (props: { delay: number | null; callback: () => void }) =>
      useTimeout(props.callback, props.delay),
    { initialProps: { delay, callback }, wrapper: StrictMode },
  );
  return { ...hook, callback };
}
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  vi.useFakeTimers();
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  warn.mockRestore();
});

describe("useTimeout", () => {
  it("runs once after the delay", () => {
    const { callback } = setup(1000);
    pass(999);
    expect(callback).not.toHaveBeenCalled();
    pass(1);
    pass(5000);
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it("begins anew with another delay and not with a render, and runs the newest callback", () => {
    const { rerender, callback } = setup(1000);
    const newest = vi.fn();
    pass(900);
    rerender({ delay: 1000, callback: newest });
    pass(100);
    expect(newest).toHaveBeenCalledTimes(1);
    rerender({ delay: 500, callback: newest });
    pass(400);
    rerender({ delay: 300, callback: newest });
    pass(299);
    expect(newest).toHaveBeenCalledTimes(1);
    pass(1);
    expect(newest).toHaveBeenCalledTimes(2);
    expect(callback).not.toHaveBeenCalled();
  });

  it("waits for start when the delay is null, and starts twice for one run", () => {
    const { result, callback } = setup(null);
    pass(DAY);
    expect(callback).not.toHaveBeenCalled();
    result.current.start(1000);
    pass(600);
    result.current.start(1000);
    pass(999);
    expect(callback).not.toHaveBeenCalled();
    pass(1);
    pass(DAY);
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it("starts with the hook's own delay, and warns when there is none", () => {
    const { result, rerender, callback } = setup(200);
    pass(200);
    result.current.start();
    pass(200);
    expect(callback).toHaveBeenCalledTimes(2);
    rerender({ delay: null, callback });
    result.current.start();
    pass(DAY);
    expect(callback).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("ends with clear, with null and with the component", () => {
    const { result, rerender, unmount, callback } = setup(1000);
    result.current.clear();
    pass(DAY);
    rerender({ delay: 500, callback });
    rerender({ delay: null, callback });
    pass(DAY);
    result.current.start(500);
    unmount();
    pass(DAY);
    // A late answer from a server.
    result.current.start(500);
    pass(DAY);
    expect(callback).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("waits longer than a browser's timer can", () => {
    const { result, callback } = setup(30 * DAY);
    // The mocked clock fires at once for too long a time, as a browser does.
    pass(30 * DAY - 1);
    expect(callback).not.toHaveBeenCalled();
    pass(1);
    expect(callback).toHaveBeenCalledTimes(1);
    result.current.start(Number.POSITIVE_INFINITY);
    pass(60 * DAY);
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it("takes a negative delay for 0, which runs after the current task", () => {
    const { result, callback } = setup(null);
    result.current.start(-5);
    expect(callback).not.toHaveBeenCalled();
    pass(0);
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it("runs nothing for NaN, and says so", () => {
    const { callback } = setup(Number.NaN);
    pass(DAY);
    expect(callback).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalled();
  });

  it("can start again from its own callback, with functions that stay the same", () => {
    const { result, rerender, callback } = setup(null);
    const { start, clear } = result.current;
    callback.mockImplementationOnce(() => start(100));
    rerender({ delay: null, callback });
    expect(result.current).toEqual({ start, clear });
    start(100);
    pass(1000);
    expect(callback).toHaveBeenCalledTimes(2);
  });

  it("keeps a start from a layout effect in StrictMode", () => {
    const callback = vi.fn();
    renderHook(
      () => {
        const { start } = useTimeout(callback, null);
        useLayoutEffect(() => start(100), [start]);
      },
      { wrapper: StrictMode },
    );
    pass(100);
    expect(callback).toHaveBeenCalledTimes(1);
  });
});

import { act, renderHook } from "@testing-library/react";
import { StrictMode, useEffect } from "react";
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import {
  type UseDebouncedCallbackOptions,
  useDebouncedCallback,
} from "./use-debounced-callback.js";

interface Props extends UseDebouncedCallbackOptions {
  delay?: number;
  name?: string;
}

/** The hook, with what it ran. The options are another object in every render. */
function start(initialProps: Props = {}) {
  const ran: string[] = [];
  const hook = renderHook(
    ({ delay = 300, name = "one", ...options }: Props) =>
      useDebouncedCallback((text: string) => void ran.push(`${name} ${text}`), delay, options),
    { initialProps, wrapper: StrictMode },
  );
  return { ...hook, ran };
}

const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));

function setVisibility(state: DocumentVisibilityState): void {
  Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
}

describe("useDebouncedCallback", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(document, "visibilityState");
  });

  it("runs once after the pause, although its options are written in the render", () => {
    const { result, rerender, ran } = start({ maxWait: 5000 });
    for (const text of ["a", "b", "c"]) {
      result.current(text);
      rerender({ maxWait: 5000 });
      pass(299);
    }
    expect(ran).toEqual([]);
    expect(result.current.isPending()).toBe(true);
    pass(1);
    expect(ran).toEqual(["one c"]);
    expect(result.current.isPending()).toBe(false);
  });

  it("runs the newest callback, and keeps its identity", () => {
    const { result, rerender, ran } = start();
    const first = result.current;
    first("a");
    rerender({ name: "two", delay: 500, leading: true, onUnmount: "flush" });
    expect(result.current).toBe(first);
    pass(500);
    expect(ran).toEqual(["two a"]);
  });

  it("runs on the first call with leading, and at least every maxWait", () => {
    const leading = start({ leading: true, trailing: false });
    leading.result.current("a");
    leading.result.current("b");
    pass(300);
    leading.result.current("c");
    expect(leading.ran).toEqual(["one a", "one c"]);

    const most = start({ maxWait: 1000 });
    for (let call = 0; call < 24; call += 1) {
      most.result.current(String(call));
      pass(100);
    }
    expect(most.ran).toHaveLength(2);
  });

  it("gives a waiting call a new delay", () => {
    const { result, rerender, ran } = start({ delay: 1000 });
    result.current("a");
    rerender({ delay: 100 });
    expect(result.current.isPending()).toBe(true);
    pass(100);
    expect(ran).toEqual(["one a"]);
  });

  it("doesn't run early when the delay changes with leading on", () => {
    const { result, rerender, ran } = start({ leading: true });
    result.current("a");
    result.current("b");
    rerender({ leading: true, delay: 400 });
    result.current("c");
    expect(ran).toEqual(["one a"]);
    pass(400);
    expect(ran).toEqual(["one a", "one c"]);
  });

  it("keeps to maxWait when the delay changes with each call", () => {
    const { result, rerender, ran } = start({ maxWait: 1000 });
    for (let call = 0; call < 24; call += 1) {
      result.current(String(call));
      rerender({ maxWait: 1000, delay: 300 + call });
      pass(100);
    }
    expect(ran).toHaveLength(2);
  });

  it("doesn't lose a waiting call to options that hold none", () => {
    const { result, rerender, ran } = start();
    result.current("a");
    rerender({ leading: true, trailing: false });
    expect(ran).toEqual(["one a"]);
    pass(1000);
    expect(ran).toEqual(["one a"]);
  });

  it("cancels and flushes", () => {
    const { result, ran } = start();
    result.current("a");
    result.current.cancel();
    pass(1000);
    expect(ran).toEqual([]);
    result.current("b");
    result.current.flush();
    result.current.flush();
    pass(1000);
    expect(ran).toEqual(["one b"]);
  });

  it("forgets a waiting call on unmount, or makes it with flush", () => {
    const cancelled = start();
    cancelled.result.current("a");
    cancelled.unmount();
    const flushed = start();
    flushed.rerender({ onUnmount: "flush" });
    flushed.result.current("b");
    flushed.unmount();
    expect(flushed.ran).toEqual(["one b"]);
    expect(vi.getTimerCount()).toBe(0);
    flushed.result.current("late");
    cancelled.result.current("late");
    pass(1000);
    expect(cancelled.ran).toEqual([]);
    expect(flushed.ran).toEqual(["one b"]);
  });

  it("makes a waiting call when the page is hidden or left, with flush only", () => {
    const cancel = start();
    const flush = start({ onUnmount: "flush" });
    cancel.result.current("a");
    flush.result.current("a");
    act(() => setVisibility("hidden"));
    expect(cancel.ran).toEqual([]);
    expect(flush.ran).toEqual(["one a"]);
    flush.result.current("b");
    window.dispatchEvent(new Event("pagehide"));
    expect(flush.ran).toEqual(["one a", "one b"]);
    flush.unmount();
    act(() => setVisibility("visible"));
  });

  it("works from an effect after StrictMode's extra unmount", () => {
    const ran = vi.fn();
    renderHook(
      () => {
        const save = useDebouncedCallback(ran, 300);
        useEffect(() => save("mounted"), [save]);
      },
      { wrapper: StrictMode },
    );
    pass(300);
    expect(ran).toHaveBeenCalledExactlyOnceWith("mounted");
  });

  it("has the parameters of the callback", () => {
    const { result } = renderHook(() => useDebouncedCallback((_id: number, _to?: string) => 1, 5));
    expectTypeOf(result.current).toBeCallableWith(1);
    expectTypeOf(result.current).toBeCallableWith(1, "a");
    // @ts-expect-error: the first one is a number.
    result.current("a");
    result.current.cancel();
  });
});

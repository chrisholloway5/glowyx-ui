import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { debounce, type RateLimited, throttle } from "./rate-limit.js";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** Calls `fn` with 0, 1, 2 … every `gap` ms. */
function steady(fn: (count: number) => void, times: number, gap: number) {
  for (let i = 0; i < times; i++) {
    fn(i);
    vi.advanceTimersByTime(gap);
  }
}

describe("debounce", () => {
  it("runs once after the pause, with the last arguments", () => {
    const fn = vi.fn();
    const limited = debounce(fn, 100);
    steady(limited, 5, 50);
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(50);
    expect(fn.mock.calls).toEqual([[4]]);
  });

  it("runs a single call once with both edges on, and a second one at the end", () => {
    const fn = vi.fn();
    const limited = debounce(fn, 100, { leading: true });
    limited("a");
    expect(fn.mock.calls).toEqual([["a"]]);
    vi.advanceTimersByTime(500);
    expect(fn).toHaveBeenCalledTimes(1);
    limited("b");
    limited("c");
    vi.advanceTimersByTime(100);
    expect(fn.mock.calls).toEqual([["a"], ["b"], ["c"]]);
  });

  it("runs only at the start with trailing off", () => {
    const fn = vi.fn();
    const limited = debounce(fn, 100, { leading: true, trailing: false });
    steady(limited, 5, 50);
    expect(limited.isPending()).toBe(false);
    vi.advanceTimersByTime(500);
    expect(fn.mock.calls).toEqual([[0]]);
    limited(9);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it.each([
    [{}, [4, 9, 11]],
    // The burst goes on after maxWait ran: no second start.
    [{ leading: true }, [0, 4, 9, 11]],
    [{ leading: true, trailing: false }, [0, 5, 10]],
  ])("runs at least every maxWait during steady calls: %o", (options, expected) => {
    const fn = vi.fn();
    const limited = debounce(fn, 100, { ...options, maxWait: 249 });
    steady(limited, 12, 50);
    vi.advanceTimersByTime(500);
    expect(fn.mock.calls.map(([count]) => count)).toEqual(expected);
  });

  it("goes by the clock where the timers come late", () => {
    const fn = vi.fn();
    const limited = debounce(fn, 100, { maxWait: 1000 });
    limited("a");
    vi.setSystemTime(Date.now() + 5000);
    limited("b");
    expect(fn.mock.calls).toEqual([["b"]]);

    const leading = debounce(fn, 100, { leading: true });
    leading("c");
    vi.setSystemTime(Date.now() + 5000);
    leading("d");
    expect(fn.mock.calls).toEqual([["b"], ["c"], ["d"]]);
  });

  it("keeps maxWait after the clock was set back", () => {
    const fn = vi.fn();
    const limited = debounce(fn, 100, { maxWait: 300 });
    limited(-1);
    vi.setSystemTime(Date.now() - 3_600_000);
    steady(limited, 10, 50);
    expect(fn).toHaveBeenCalled();
  });

  it("waits for the end of the task with a wait of 0", () => {
    const fn = vi.fn();
    const limited = debounce(fn, 0, { leading: true });
    limited(1);
    limited(2);
    limited(3);
    expect(fn.mock.calls).toEqual([[1]]);
    vi.advanceTimersByTime(1);
    expect(fn.mock.calls).toEqual([[1], [3]]);
  });

  it("waits for flush alone with a wait of Infinity", () => {
    const fn = vi.fn();
    const limited = debounce(fn, Number.POSITIVE_INFINITY);
    limited("a");
    vi.advanceTimersByTime(60_000);
    expect(fn).not.toHaveBeenCalled();
    limited.flush();
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe("throttle", () => {
  it("runs at once, then at most once in the time, and the last call arrives", () => {
    const at: [number, number][] = [];
    const start = Date.now();
    const limited = throttle((count: number) => at.push([count, Date.now() - start]), 100);
    steady(limited, 7, 30);
    vi.advanceTimersByTime(500);
    expect(at).toEqual([
      [0, 0],
      [3, 100],
      [6, 200],
    ]);
    vi.advanceTimersByTime(30);
    limited(7);
    expect(at.at(-1)).toEqual([7, 740]);
  });

  it("runs a single call once", () => {
    const fn = vi.fn();
    throttle(fn, 100)();
    vi.advanceTimersByTime(500);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("keeps the distance after a call that waited", () => {
    const fn = vi.fn();
    const limited = throttle(fn, 100);
    limited(1);
    limited(2);
    vi.advanceTimersByTime(199);
    limited(3);
    expect(fn.mock.calls).toEqual([[1], [2]]);
    vi.advanceTimersByTime(1);
    expect(fn.mock.calls).toEqual([[1], [2], [3]]);
  });

  it("waits first with leading off, and drops the rest with trailing off", () => {
    const late = vi.fn();
    const limited = throttle(late, 100, { leading: false });
    limited(1);
    limited(2);
    expect(late).not.toHaveBeenCalled();
    vi.advanceTimersByTime(100);
    expect(late.mock.calls).toEqual([[2]]);

    const early = vi.fn();
    const first = throttle(early, 100, { trailing: false });
    first(1);
    first(2);
    expect(first.isPending()).toBe(false);
    vi.advanceTimersByTime(100);
    first(3);
    expect(early.mock.calls).toEqual([[1], [3]]);
  });

  it("goes by the clock where the timers come late", () => {
    const fn = vi.fn();
    const limited = throttle(fn, 100);
    limited(1);
    limited(2);
    vi.setSystemTime(Date.now() + 5000);
    limited(3);
    vi.advanceTimersByTime(500);
    expect(fn.mock.calls).toEqual([[1], [3]]);
  });

  it("runs once for each frame", () => {
    const fn = vi.fn();
    const limited = throttle(fn, "frame");
    limited(1);
    limited(2);
    limited(3);
    expect(fn.mock.calls).toEqual([[1]]);
    vi.advanceTimersToNextFrame();
    expect(fn.mock.calls).toEqual([[1], [3]]);
    limited(4);
    vi.advanceTimersToNextFrame();
    vi.advanceTimersToNextFrame();
    expect(fn.mock.calls).toEqual([[1], [3], [4]]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([
    ["in a tab that draws none", () => 1],
    ["without requestAnimationFrame", undefined],
  ])("a waiting frame call still runs %s", (_, frame) => {
    vi.stubGlobal("requestAnimationFrame", frame);
    const fn = vi.fn();
    const limited = throttle(fn, "frame");
    limited(1);
    limited(2);
    vi.advanceTimersByTime(100);
    expect(fn.mock.calls).toEqual([[1], [2]]);
  });
});

describe.each([
  ["debounce", (fn: (...args: unknown[]) => unknown) => debounce(fn, 100)],
  ["throttle", (fn: (...args: unknown[]) => unknown) => throttle(fn, 100, { leading: false })],
])("%s", (_, limit) => {
  it("forgets a call on cancel, makes it on flush, and says whether one waits", () => {
    const fn = vi.fn();
    const limited = limit(fn);
    expect(limited.isPending()).toBe(false);
    limited.flush();
    expect(fn).not.toHaveBeenCalled();

    limited(1);
    expect(limited.isPending()).toBe(true);
    limited.cancel();
    expect(limited.isPending()).toBe(false);
    vi.advanceTimersByTime(500);
    expect(fn).not.toHaveBeenCalled();

    limited(2);
    limited.flush();
    expect(limited.isPending()).toBe(false);
    expect(fn.mock.calls).toEqual([[2]]);
    vi.advanceTimersByTime(500);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("works on after a call that threw", () => {
    const fn = vi.fn().mockImplementationOnce(() => {
      throw new Error("no");
    });
    const limited = limit(fn);
    limited(1);
    expect(() => limited.flush()).toThrow("no");
    expect(limited.isPending()).toBe(false);
    vi.advanceTimersByTime(500);
    limited(2);
    vi.advanceTimersByTime(100);
    expect(fn.mock.calls).toEqual([[1], [2]]);
  });

  it("may be called from inside the function", () => {
    const fn = vi.fn();
    const limited = limit((count) => {
      fn(count);
      if (Number(count) < 3) limited(Number(count) + 1);
    });
    limited(1);
    vi.advanceTimersByTime(300);
    expect(fn.mock.calls).toEqual([[1], [2], [3]]);
  });

  it("passes `this` on", () => {
    const fn = vi.fn(function (this: unknown) {
      return this;
    });
    const owner = { limited: limit(fn) };
    owner.limited();
    owner.limited.flush();
    expect(fn.mock.contexts).toEqual([owner]);
  });
});

it("throws when both edges are off", () => {
  const off = { leading: false, trailing: false };
  expect(() => debounce(() => {}, 1, off)).toThrow("debounce with leading and trailing both off");
  expect(() => throttle(() => {}, 1, off)).toThrow("throttle with leading and trailing both off");
});

it("has the parameters of the function, and returns nothing", () => {
  const limited = debounce(async (name: string, count?: number) => `${name}${count}`, 1);
  expectTypeOf(limited).toEqualTypeOf<RateLimited<[name: string, count?: number]>>();
  expectTypeOf(limited).returns.toBeVoid();
});

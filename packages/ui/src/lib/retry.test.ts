import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { backoffDelay, retry, wait } from "./retry.js";

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(0);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Fails so many times, with "error 1", "error 2" and on, and then answers. */
function flaky(failures: number) {
  return vi.fn(async ({ attempt }: { attempt: number }) => {
    if (attempt <= failures) throw new Error(`error ${attempt}`);
    return `answer ${attempt}`;
  });
}
const always = Number.POSITIVE_INFINITY;

/** The promise's end, looked at without an unhandled rejection. */
function watch<T>(promise: Promise<T>) {
  const seen: { value?: T; error?: unknown } = {};
  promise.then(
    (value) => {
      seen.value = value;
    },
    (error) => {
      seen.error = error;
    },
  );
  return seen;
}

describe("retry", () => {
  it("succeeds on the third attempt, after pauses that double", async () => {
    const task = flaky(2);
    const seen = watch(retry(task));
    await vi.advanceTimersByTimeAsync(499);
    expect(task).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(task).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(999);
    expect(task).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(seen.value).toBe("answer 3");
  });

  it("gives the last error after the last attempt, untouched", async () => {
    const task = flaky(always);
    const seen = watch(retry(task, { attempts: 3 }));
    await vi.runAllTimersAsync();
    expect(task).toHaveBeenCalledTimes(3);
    expect(seen.error).toEqual(new Error("error 3"));
  });

  it.each([1, 0])("is a plain call with attempts of %s", async (attempts) => {
    const task = flaky(always);
    await expect(retry(task, { attempts })).rejects.toThrow("error 1");
    expect(task).toHaveBeenCalledTimes(1);
  });

  it("tries four times when attempts is negative or no number", async () => {
    for (const attempts of [-1, Number.NaN]) {
      const task = flaky(always);
      watch(retry(task, { attempts }));
      await vi.runAllTimersAsync();
      expect(task).toHaveBeenCalledTimes(4);
    }
  });

  it("counts a task that throws at once as a failed one", async () => {
    const seen = watch(
      retry(({ attempt }): string => {
        if (attempt === 1) throw new Error("no address");
        return "fine";
      }),
    );
    await vi.runAllTimersAsync();
    expect(seen.value).toBe("fine");
  });

  it("asks shouldRetry, with the error and the attempt, but not after the last", async () => {
    const shouldRetry = vi.fn((_error: unknown, attempt: number) => attempt < 2);
    const seen = watch(retry(flaky(always), { shouldRetry }));
    await vi.runAllTimersAsync();
    expect(shouldRetry.mock.calls).toEqual([
      [new Error("error 1"), 1],
      [new Error("error 2"), 2],
    ]);
    expect(seen.error).toEqual(new Error("error 2"));

    shouldRetry.mockClear();
    await expect(retry(flaky(always), { attempts: 1, shouldRetry })).rejects.toThrow("error 1");
    expect(shouldRetry).not.toHaveBeenCalled();
  });

  it("takes a number from shouldRetry as the pause, however long", async () => {
    const task = flaky(1);
    watch(retry(task, { maxDelay: 1000, shouldRetry: () => 60_000 }));
    await vi.advanceTimersByTimeAsync(59_999);
    expect(task).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(task).toHaveBeenCalledTimes(2);
  });

  it("tries again at once for 0, and after its own pause for no number", async () => {
    const atOnce = flaky(1);
    watch(retry(atOnce, { shouldRetry: () => 0 }));
    await vi.advanceTimersByTimeAsync(0);
    expect(atOnce).toHaveBeenCalledTimes(2);

    const missing = flaky(1);
    watch(retry(missing, { shouldRetry: () => Number.NaN }));
    await vi.advanceTimersByTimeAsync(499);
    expect(missing).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(missing).toHaveBeenCalledTimes(2);
  });

  it("ends at an AbortError, and leaves a TimeoutError to another try", async () => {
    const stopped = vi.fn(async () => {
      throw new DOMException("Stopped", "AbortError");
    });
    await expect(retry(stopped)).rejects.toThrow("Stopped");
    expect(stopped).toHaveBeenCalledTimes(1);

    const late = vi.fn(async () => {
      throw new DOMException("Late", "TimeoutError");
    });
    watch(retry(late));
    await vi.runAllTimersAsync();
    expect(late).toHaveBeenCalledTimes(4);
  });

  it("rejects at once when it is stopped during a pause, and leaves no timer", async () => {
    const controller = new AbortController();
    const task = flaky(always);
    const seen = watch(retry(task, { signal: controller.signal }));
    await vi.advanceTimersByTimeAsync(100);
    expect(vi.getTimerCount()).toBe(1);
    controller.abort(new Error("left the page"));
    await vi.advanceTimersByTimeAsync(0);
    expect(seen.error).toEqual(new Error("left the page"));
    expect(vi.getTimerCount()).toBe(0);
    expect(task).toHaveBeenCalledTimes(1);
  });

  it("doesn't begin when it is stopped already", async () => {
    const task = flaky(0);
    await expect(retry(task, { signal: AbortSignal.abort() })).rejects.toThrow(
      expect.objectContaining({ name: "AbortError" }),
    );
    expect(task).not.toHaveBeenCalled();
  });

  it("doesn't ask shouldRetry when the task fails because it was stopped", async () => {
    const controller = new AbortController();
    const shouldRetry = vi.fn(() => true);
    const task = vi.fn(async ({ signal }: { signal: AbortSignal }) => {
      controller.abort();
      signal.throwIfAborted();
    });
    await expect(retry(task, { signal: controller.signal, shouldRetry })).rejects.toThrow();
    expect(shouldRetry).not.toHaveBeenCalled();
    expect(task).toHaveBeenCalledTimes(1);
  });

  it("gives back what the task gives", () => {
    expectTypeOf(retry(async () => 5)).toEqualTypeOf<Promise<number>>();
    expectTypeOf(retry(() => "now")).toEqualTypeOf<Promise<string>>();
  });
});

describe("backoffDelay", () => {
  it("doubles, and never goes over maxDelay", () => {
    expect([1, 2, 3, 4].map((attempt) => backoffDelay(attempt))).toEqual([500, 1000, 2000, 4000]);
    expect(backoffDelay(5000)).toBe(30_000);
    expect(backoffDelay(5000, { maxDelay: 10 })).toBe(10);
    expect(backoffDelay(5000, { delay: 0 })).toBe(0);
  });

  it("leaves only the share to chance that jitter names", () => {
    const random = vi.mocked(Math.random).mockReturnValue(1);
    expect(backoffDelay(1)).toBe(250);
    expect(backoffDelay(1, { jitter: 0 })).toBe(500);
    expect(backoffDelay(1, { jitter: 1 })).toBe(0);
    expect(backoffDelay(1, { jitter: 7 })).toBe(0);
    random.mockReturnValue(0.5);
    expect(backoffDelay(1)).toBe(375);
  });

  it("takes the defaults for numbers that are none", () => {
    expect(
      backoffDelay(2, { delay: -1, factor: Number.NaN, maxDelay: -5, jitter: Number.NaN }),
    ).toBe(1000);
  });
});

describe("wait", () => {
  it("lets go of the signal when the time is over", async () => {
    const { signal } = new AbortController();
    const remove = vi.spyOn(signal, "removeEventListener");
    const seen = vi.fn();
    wait(200, { signal }).then(seen);
    await vi.advanceTimersByTimeAsync(199);
    expect(seen).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(seen).toHaveBeenCalled();
    expect(remove).toHaveBeenCalled();
  });

  it("waits longer than a timer can", async () => {
    const seen = vi.fn();
    wait(2 ** 31 + 1000).then(seen);
    await vi.advanceTimersByTimeAsync(2 ** 31);
    expect(seen).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1000);
    expect(seen).toHaveBeenCalled();
  });

  it("is over at once for a negative time", async () => {
    const seen = vi.fn();
    wait(-5).then(seen);
    await vi.advanceTimersByTimeAsync(0);
    expect(seen).toHaveBeenCalled();
  });
});

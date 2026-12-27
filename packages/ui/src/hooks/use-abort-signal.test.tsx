import { act, renderHook } from "@testing-library/react";
import { StrictMode, useEffect, useLayoutEffect } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAbortSignal } from "./use-abort-signal.js";

function setup() {
  return renderHook(() => useAbortSignal());
}

function Page() {
  const { next, abort } = useAbortSignal();
  return <button onClick={() => next()} onBlur={() => abort()} type="button" />;
}

const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("useAbortSignal", () => {
  it("ends the signal it gave before when a newer one begins", () => {
    const { result } = setup();
    const first = result.current.next();
    const second = result.current.next();
    expect(second.aborted).toBe(false);
    expect(first.aborted).toBe(true);
    expect(first.reason.name).toBe("AbortError");
  });

  it("ends a signal with a TimeoutError when its time runs out", () => {
    const { result } = setup();
    const slow = result.current.next({ timeout: 1000 });
    pass(999);
    expect(slow.aborted).toBe(false);
    pass(1);
    expect(slow.aborted).toBe(true);
    expect(slow.reason.name).toBe("TimeoutError");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("leaves no timer behind when a signal with a timeout is replaced", () => {
    const { result } = setup();
    const timed = result.current.next({ timeout: 1000 });
    const newest = result.current.next();
    pass(5000);
    expect(timed.reason.name).toBe("AbortError");
    expect(newest.aborted).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("ends with the app's own signal and with its reason", () => {
    const { result } = setup();
    const own = new AbortController();
    const linked = result.current.next({ signal: own.signal });
    const why = new Error("the page went away");
    own.abort(why);
    expect(linked.aborted).toBe(true);
    expect(linked.reason).toBe(why);
  });

  it("ends at once with a signal of the app that was aborted before", () => {
    const { result } = setup();
    const done = new AbortController();
    done.abort();
    const late = result.current.next({ signal: done.signal });
    expect(late.aborted).toBe(true);
    expect(late.reason).toBe(done.signal.reason);
    expect(result.current.next({ timeout: 10, signal: done.signal }).aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("leaves no timer behind when the app's own signal ends it", () => {
    const { result } = setup();
    const own = new AbortController();
    result.current.next({ timeout: 1000, signal: own.signal });
    own.abort();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("ends the present signal when the component goes, and gives an ended one after", () => {
    const { result, unmount } = setup();
    const live = result.current.next({ timeout: 5000 });
    unmount();
    expect(live.aborted).toBe(true);
    expect(live.reason.name).toBe("AbortError");
    expect(vi.getTimerCount()).toBe(0);

    const after = result.current.next();
    expect(after.aborted).toBe(true);
    expect(after.reason.name).toBe("AbortError");
  });

  it("works again after StrictMode has mounted it twice", () => {
    const seen: AbortSignal[] = [];
    renderHook(
      () => {
        const { next } = useAbortSignal();
        useEffect(() => {
          seen.push(next());
        }, [next]);
      },
      { wrapper: StrictMode },
    );
    expect(seen).toHaveLength(2);
    expect(seen[0]?.aborted).toBe(true);
    expect(seen[1]?.aborted).toBe(false);
  });

  it("ends with a reason of its own, and keeps the same functions", () => {
    const { result, rerender } = setup();
    const { next, abort } = result.current;
    const live = next();
    const why = new Error("the user closed the panel");
    abort(why);
    expect(live.aborted).toBe(true);
    expect(live.reason).toBe(why);

    rerender();
    expect(result.current.next).toBe(next);
    expect(result.current.abort).toBe(abort);

    // Nothing is held now: aborting again changes nothing and throws nothing.
    abort();
    const other = next();
    abort();
    expect(other.aborted).toBe(true);
    expect(other.reason.name).toBe("AbortError");
  });

  it("waits without an end for a time that no timer can wait", () => {
    const { result } = setup();
    const signal = result.current.next({ timeout: Number.POSITIVE_INFINITY });
    result.current.next({ timeout: 2 ** 31, signal });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("gives one to a layout effect too", () => {
    let signal: AbortSignal | undefined;
    renderHook(() => {
      const { next } = useAbortSignal();
      useLayoutEffect(() => {
        signal = next();
      }, [next]);
    });
    expect(signal?.aborted).toBe(false);
  });

  it("does nothing on a server", () => {
    expect(renderToString(<Page />)).toContain("button");
  });
});

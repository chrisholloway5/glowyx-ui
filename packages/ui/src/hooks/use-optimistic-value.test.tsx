import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseOptimisticValueOptions, useOptimisticValue } from "./use-optimistic-value.js";

type Answer = { value: number } | undefined;

function Probe() {
  return useOptimisticValue({ value: 4, onCommit: () => {} }).value;
}

/** The hook with a server that answers when it is told to. */
function setup(initial: Partial<UseOptimisticValueOptions<number>> = {}) {
  const requests: { resolve: (answer?: Answer) => void; reject: (reason?: unknown) => void }[] = [];
  const onCommit = vi.fn(
    (_next: number) =>
      new Promise<Answer>((resolve, reject) => {
        requests.push({ resolve: (answer) => resolve(answer), reject });
      }),
  );
  const hook = renderHook((props: UseOptimisticValueOptions<number>) => useOptimisticValue(props), {
    initialProps: { value: 1, onCommit, ...initial },
    wrapper: StrictMode,
  });
  return {
    ...hook,
    onCommit,
    sent: () => onCommit.mock.calls.map(([next]) => next),
    save: (value: number) => hook.rerender({ onCommit, ...initial, value }),
    set: (next: number | ((last: number) => number)) => act(() => hook.result.current.set(next)),
    answer: (index: number, answer?: Answer) => act(async () => requests[index]?.resolve(answer)),
    refuse: (index: number, reason?: unknown) => act(async () => requests[index]?.reject(reason)),
  };
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("useOptimisticValue", () => {
  it("shows a change at once, and is pending until the answer", async () => {
    const { result, set, sent, answer, save } = setup();
    set(2);
    expect(result.current).toMatchObject({ value: 2, pending: true, error: null });
    expect(sent()).toEqual([2]);
    await answer(0);
    expect(result.current).toMatchObject({ value: 2, pending: false });
    save(2);
    save(7);
    expect(result.current.value).toBe(7);
  });

  it("sends only the last of five quick changes", () => {
    const { result, set, sent } = setup({ delay: 400 });
    for (let press = 0; press < 5; press++) {
      set((last) => last + 1);
      act(() => vi.advanceTimersByTime(399));
    }
    expect(result.current).toMatchObject({ value: 6, pending: true });
    expect(sent()).toEqual([]);
    act(() => vi.advanceTimersByTime(1));
    expect(sent()).toEqual([6]);
  });

  it("has one request at a time, and then sends the newest", async () => {
    const { result, set, sent, answer } = setup();
    for (const next of [2, 3, 4]) set(next);
    expect(sent()).toEqual([2]);
    await answer(0, { value: 2 });
    expect(sent()).toEqual([2, 4]);
    expect(result.current).toMatchObject({ value: 4, pending: true });
    await answer(1);
    expect(result.current).toMatchObject({ value: 4, pending: false });
  });

  it("sends nothing more when the newest is what the server has by now", async () => {
    const { result, set, sent, answer } = setup();
    for (const next of [2, 1, 2]) set(next);
    await answer(0);
    expect(sent()).toEqual([2]);
    expect(result.current).toMatchObject({ value: 2, pending: false });
  });

  it("sends the old value when a change to it is on its way", async () => {
    const { result, set, sent, answer } = setup();
    set(2);
    set(1);
    await answer(0);
    expect(sent()).toEqual([2, 1]);
    await answer(1);
    expect(result.current).toMatchObject({ value: 1, pending: false });
  });

  it("sends nothing when the value is back before the delay is over", () => {
    const { result, set, sent } = setup({ delay: 400 });
    set(2);
    set(1);
    act(() => vi.advanceTimersByTime(1000));
    expect(sent()).toEqual([]);
    expect(result.current.pending).toBe(false);
  });

  it("goes back and says why when saving fails, until the next change", async () => {
    const { result, set, refuse } = setup();
    const reason = new Error("Sold out");
    set(2);
    await refuse(0, reason);
    expect(result.current).toMatchObject({ value: 1, pending: false, error: reason });
    set(3);
    expect(result.current).toMatchObject({ value: 3, error: null });
    await refuse(1);
    expect(result.current.error).toBeInstanceOf(Error);
  });

  it("goes back to the last value that was saved, not further", async () => {
    const { result, set, answer, refuse } = setup();
    set(2);
    await answer(0);
    set(3);
    await refuse(1, "no");
    expect(result.current).toMatchObject({ value: 2, error: "no" });
  });

  it("sends a newer choice also after an older one has failed", async () => {
    const { result, set, sent, refuse, answer } = setup();
    set(2);
    set(3);
    await refuse(0, "no");
    expect(sent()).toEqual([2, 3]);
    expect(result.current).toMatchObject({ value: 3, pending: true, error: null });
    await answer(1);
    expect(result.current).toMatchObject({ value: 3, pending: false, error: null });
  });

  it("shows what the server has taken instead", async () => {
    const { result, set, answer, save } = setup({ value: 3 });
    set(5);
    await answer(0, { value: 3 });
    expect(result.current).toMatchObject({ value: 3, pending: false });
    set(5);
    await answer(1, { value: 4 });
    expect(result.current.value).toBe(4);
    save(6);
    expect(result.current.value).toBe(6);
  });

  it("believes a saved value that comes before the answer", async () => {
    const { result, set, save, answer } = setup();
    set(5);
    save(3);
    expect(result.current).toMatchObject({ value: 5, pending: true });
    await answer(0);
    expect(result.current).toMatchObject({ value: 3, pending: false });
  });

  it("doesn't take the late echo of an earlier change for the answer to this one", async () => {
    const { result, set, save, answer } = setup();
    set(2);
    set(3);
    await answer(0);
    save(2);
    expect(result.current).toMatchObject({ value: 3, pending: true });
    await answer(1);
    expect(result.current).toMatchObject({ value: 3, pending: false });
    save(3);
    save(4);
    expect(result.current.value).toBe(4);
  });

  it("survives a list that is made anew at every render without isEqual", () => {
    const { result } = renderHook(() => useOptimisticValue({ value: ["new"], onCommit: () => {} }));
    act(() => result.current.set(["new", "blue"]));
    expect(result.current).toMatchObject({ value: ["new"], pending: false });
  });

  it("counts any other answer as saved", () => {
    const onCommit = vi.fn(() => true as unknown as undefined);
    const { result, set } = setup({ onCommit });
    set(2);
    expect(result.current).toMatchObject({ value: 2, error: null });
  });

  it("counts as saved without a promise, and catches what is thrown", () => {
    const onCommit = vi.fn();
    const { result, set } = setup({ onCommit });
    set(2);
    expect(result.current).toMatchObject({ value: 2, pending: false });
    onCommit.mockImplementation(() => {
      throw "no";
    });
    set(3);
    expect(result.current).toMatchObject({ value: 2, pending: false, error: "no" });
  });

  it("sends a waiting change at once with flush, and once", () => {
    const { result, set, sent } = setup({ delay: 400 });
    act(() => result.current.flush());
    set(2);
    act(() => result.current.flush());
    act(() => vi.advanceTimersByTime(1000));
    expect(sent()).toEqual([2]);
  });

  it("sends a waiting change on unmount, once in StrictMode", () => {
    const { set, sent, unmount } = setup({ delay: 400 });
    set(2);
    unmount();
    vi.advanceTimersByTime(1000);
    expect(sent()).toEqual([2]);
  });

  it("sends a waiting change on unmount after the one on its way", async () => {
    const { set, sent, unmount, answer } = setup();
    set(2);
    set(3);
    unmount();
    expect(sent()).toEqual([2]);
    await answer(0);
    expect(sent()).toEqual([2, 3]);
  });

  it("waits for no answer when the page is left, and ignores the older one", async () => {
    const { result, set, sent, answer } = setup();
    set(2);
    set(3);
    act(() => void window.dispatchEvent(new Event("pagehide")));
    expect(sent()).toEqual([2, 3]);
    await answer(1);
    await answer(0, { value: 2 });
    expect(result.current).toMatchObject({ value: 3, pending: false });
  });

  it("takes objects that are made anew with isEqual", async () => {
    const onCommit = vi.fn();
    const { result, rerender } = renderHook(
      ({ tags }) =>
        useOptimisticValue({
          value: [...tags],
          onCommit,
          isEqual: (a, b) => a.join() === b.join(),
        }),
      { initialProps: { tags: ["new"] } },
    );
    act(() => result.current.set(["new", "blue"]));
    rerender({ tags: ["new"] });
    expect(result.current.value).toEqual(["new", "blue"]);
    rerender({ tags: ["old"] });
    expect(result.current.value).toEqual(["old"]);
  });

  it("shows the saved value on a server", () => {
    expect(renderToString(<Probe />)).toBe("4");
  });
});

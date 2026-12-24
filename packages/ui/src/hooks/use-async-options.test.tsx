import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type AsyncOptionsPage,
  type AsyncOptionsRequest,
  type UseAsyncOptionsOptions,
  useAsyncOptions,
} from "./use-async-options.js";

type Page = AsyncOptionsPage<string>;
type Options = Partial<UseAsyncOptionsOptions<string>>;

/** A server whose answers come when the test says so. */
function server() {
  const calls: (AsyncOptionsRequest & {
    answer: (items: string[], cursor?: string) => Promise<void>;
    fail: (error: unknown) => Promise<void>;
  })[] = [];
  const load = vi.fn(
    (request: AsyncOptionsRequest) =>
      new Promise<Page>((resolve, reject) => {
        calls.push({
          ...request,
          answer: (items, cursor) => act(async () => resolve({ items, cursor })),
          fail: (error) => act(async () => reject(error)),
        });
      }),
  );
  return { calls, load, queries: () => calls.map(({ query }) => query) };
}

const open = (load: UseAsyncOptionsOptions<string>["load"], options: Options = {}) =>
  renderHook((props: Options) => useAsyncOptions<string>({ load, ...props }), {
    initialProps: options,
    wrapper: StrictMode,
  });
const wait = (ms = 250) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const nothing = async () => ({ items: [] });
function Server() {
  return <>{useAsyncOptions<string>({ load: nothing, initialItems: ["Oslo"] }).items}</>;
}

describe("useAsyncOptions", () => {
  it("sends one request after a pause in the typing", async () => {
    const { calls, load, queries } = server();
    const { result } = open(load);
    for (const text of ["b", "be", "ber"]) {
      act(() => result.current.setQuery(text));
      wait(100);
    }
    expect(result.current).toMatchObject({ query: "ber", status: "waiting" });
    expect(load).not.toHaveBeenCalled();
    wait();
    expect(queries()).toEqual(["ber"]);
    expect(result.current.status).toBe("loading");
    await calls[0]?.answer(["Bergen", "Berlin"]);
    expect(result.current).toMatchObject({
      items: ["Bergen", "Berlin"],
      status: "ready",
      hasMore: false,
      statusText: "2 results",
    });
  });

  it("never lets a late answer win, whether or not load heeds the signal", async () => {
    const { calls, load } = server();
    const { result } = open(load, { delay: 0 });
    act(() => result.current.setQuery("b"));
    act(() => result.current.setQuery("be"));
    expect(calls.map(({ signal }) => signal.aborted)).toEqual([true, false]);
    await calls[1]?.answer(["Berlin"]);
    await calls[0]?.answer(["Bath"]);
    expect(result.current).toMatchObject({ items: ["Berlin"], status: "ready" });
  });

  it("doesn't take an aborted request for an error", async () => {
    const { calls, load } = server();
    const { result } = open(load, { delay: 0 });
    act(() => result.current.setQuery("b"));
    act(() => result.current.setQuery("be"));
    await calls[0]?.fail(new DOMException("Aborted", "AbortError"));
    expect(result.current).toMatchObject({ status: "loading", error: undefined });
  });

  it("loads the empty query when the list opens, not before, and only once", async () => {
    const { calls, load, queries } = server();
    const { result } = open(load);
    wait(1000);
    expect(load).not.toHaveBeenCalled();
    expect(result.current).toMatchObject({ status: "idle", statusText: "" });
    act(() => result.current.onOpenChange(true));
    expect(queries()).toEqual([""]);
    act(() => result.current.onOpenChange(true));
    await calls[0]?.answer(["Athens"]);
    act(() => result.current.onOpenChange(false));
    act(() => result.current.onOpenChange(true));
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("leaves the pause alone when typing is what opens the list", () => {
    const { load } = server();
    const { result } = open(load);
    act(() => {
      result.current.setQuery("b");
      result.current.onOpenChange(true);
    });
    expect(load).not.toHaveBeenCalled();
    wait();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("doesn't ask for the text of a choice until the list opens again", () => {
    const { load, queries } = server();
    const { result } = open(load, { delay: 0 });
    act(() => {
      result.current.onOpenChange(true);
      result.current.setQuery("Berlin", { reason: "item-press" });
      result.current.onOpenChange(false);
    });
    expect(result.current).toMatchObject({ query: "Berlin", status: "idle" });
    expect(queries()).toEqual([""]);
    act(() => result.current.onOpenChange(true));
    expect(queries()).toEqual(["", "Berlin"]);
  });

  it("doesn't tell of the results of one text beside another", async () => {
    const { calls, load } = server();
    const { result } = open(load, { delay: 0 });
    act(() => result.current.setQuery("b"));
    act(() => result.current.onOpenChange(true));
    await calls[0]?.answer(["Bern"]);
    expect(result.current.statusText).toBe("1 result");
    act(() => result.current.onOpenChange(false));
    act(() => result.current.setQuery("", { reason: "clear-press" }));
    expect(result.current).toMatchObject({ status: "idle", statusText: "" });
    // Nor of the error that another text ended in, which retry would send for this one.
    act(() => result.current.setQuery("x"));
    await calls[1]?.fail(new Error("offline"));
    act(() => result.current.setQuery("Bern", { reason: "item-press" }));
    expect(result.current).toMatchObject({ status: "idle", error: undefined, statusText: "" });
    act(() => result.current.retry());
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("keeps the old items while new ones load, unless told not to", async () => {
    for (const [keepPrevious, items] of [
      [true, ["Berlin"]],
      [false, []],
    ] as const) {
      const { calls, load } = server();
      const { result } = open(load, { delay: 0, keepPrevious });
      act(() => result.current.setQuery("b"));
      await calls[0]?.answer(["Berlin"]);
      act(() => result.current.setQuery("be"));
      expect(result.current.items).toEqual(items);
    }
  });

  it("knows an answer again, spaces apart, unless the cache is off", async () => {
    for (const [cache, times] of [
      [true, 2],
      [false, 3],
    ] as const) {
      const { calls, load } = server();
      const { result } = open(load, { delay: 0, cache });
      act(() => result.current.setQuery("b"));
      await calls[0]?.answer(["Berlin"], "2");
      act(() => result.current.setQuery("b "));
      act(() => result.current.setQuery("p"));
      await calls[1]?.answer(["Paris"]);
      act(() => result.current.setQuery("b"));
      expect(load).toHaveBeenCalledTimes(times);
      if (cache) expect(result.current).toMatchObject({ items: ["Berlin"], hasMore: true });
    }
  });

  it("adds page after page and stops at the end", async () => {
    const { calls, load } = server();
    const { result } = open(load, { delay: 0 });
    act(() => result.current.setQuery("b"));
    await calls[0]?.answer(["Bath"], "page 2");
    expect(result.current.hasMore).toBe(true);
    act(() => {
      result.current.loadMore();
      result.current.loadMore();
    });
    expect(calls).toHaveLength(2);
    expect(calls[1]).toMatchObject({ query: "b", cursor: "page 2" });
    expect(result.current).toMatchObject({ status: "loading-more", items: ["Bath"] });
    await calls[1]?.answer(["Berlin"]);
    expect(result.current).toMatchObject({ items: ["Bath", "Berlin"], hasMore: false });
    act(() => result.current.loadMore());
    expect(calls).toHaveLength(2);
  });

  it("tells of an error, and retry sends it again", async () => {
    const { calls, load } = server();
    const { result } = open(load, { delay: 0 });
    act(() => result.current.setQuery("b"));
    const error = new Error("offline");
    await calls[0]?.fail(error);
    expect(result.current).toMatchObject({
      status: "error",
      error,
      items: [],
      statusText: "Could not load, try again",
    });
    act(() => result.current.retry());
    expect(result.current).toMatchObject({ status: "loading", error: undefined });
    await calls[1]?.answer(["Berlin"]);
    expect(result.current.items).toEqual(["Berlin"]);
    act(() => result.current.retry());
    expect(calls).toHaveLength(2);
  });

  it("keeps the first page when a further one fails, and retry asks for that one", async () => {
    const { calls, load } = server();
    const { result } = open(load, { delay: 0 });
    act(() => result.current.setQuery("b"));
    await calls[0]?.answer(["Bath"], "page 2");
    act(() => result.current.loadMore());
    await calls[1]?.fail(new Error("offline"));
    expect(result.current).toMatchObject({ status: "error", items: ["Bath"], hasMore: true });
    act(() => result.current.retry());
    expect(calls[2]?.cursor).toBe("page 2");
    await calls[2]?.answer(["Berlin"]);
    expect(result.current.items).toEqual(["Bath", "Berlin"]);
  });

  it("takes a load that throws at once for a failure", async () => {
    const { result } = open(
      () => {
        throw new Error("no address");
      },
      { delay: 0 },
    );
    await act(async () => result.current.setQuery("b"));
    expect(result.current.status).toBe("error");
  });

  it("asks for nothing below minLength, and lets go of what was there", async () => {
    const { calls, load, queries } = server();
    const { result } = open(load, { delay: 0, minLength: 2 });
    act(() => result.current.onOpenChange(true));
    act(() => result.current.setQuery("b"));
    expect(load).not.toHaveBeenCalled();
    act(() => result.current.setQuery("be"));
    await calls[0]?.answer(["Berlin"]);
    act(() => result.current.setQuery("b"));
    expect(result.current).toMatchObject({ status: "idle", items: [], statusText: "" });
    expect(queries()).toEqual(["be"]);
  });

  it("shows initialItems for the empty query and never loads it", async () => {
    const { calls, load, queries } = server();
    const { result } = open(load, { delay: 0, initialItems: ["Oslo"] });
    expect(result.current).toMatchObject({ items: ["Oslo"], status: "idle" });
    act(() => result.current.onOpenChange(true));
    act(() => result.current.setQuery("b"));
    await calls[0]?.answer(["Berlin"]);
    act(() => result.current.setQuery(""));
    expect(result.current).toMatchObject({ items: ["Oslo"], status: "ready" });
    expect(queries()).toEqual(["b"]);
  });

  it("says nothing for the first 300 ms, then that it loads", async () => {
    const { calls, load } = server();
    const { result } = open(load, {
      delay: 0,
      labels: { loading: "Lädt", results: (count, more) => `${count}${more ? "+" : ""}` },
    });
    act(() => result.current.setQuery("b"));
    wait(299);
    expect(result.current.statusText).toBe("");
    wait(1);
    expect(result.current.statusText).toBe("Lädt");
    await calls[0]?.answer(["Berlin"], "2");
    expect(result.current.statusText).toBe("1+");
  });

  it("does nothing after it is gone", async () => {
    const { calls, load } = server();
    const waiting = open(load);
    act(() => waiting.result.current.setQuery("b"));
    waiting.unmount();
    wait(1000);
    expect(load).not.toHaveBeenCalled();
    const loading = open(load, { delay: 0 });
    act(() => loading.result.current.setQuery("b"));
    loading.unmount();
    expect(calls[0]?.signal.aborted).toBe(true);
    await calls[0]?.answer(["Berlin"]);
    expect(loading.result.current.items).toEqual([]);
  });

  it("gives functions that stay the same, and renders on a server", () => {
    const { load } = server();
    const { result } = open(load);
    const first = result.current;
    act(() => result.current.setQuery("b"));
    for (const name of ["setQuery", "loadMore", "retry", "onOpenChange"] as const)
      expect(result.current[name]).toBe(first[name]);
    expect(renderToString(<Server />)).toBe("Oslo");
  });
});

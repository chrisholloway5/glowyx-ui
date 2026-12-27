import { act, render, renderHook, screen } from "@testing-library/react";
import { createElement, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LoadMore } from "../components/ui/load-more.js";
import {
  type LoadedPage,
  type LoadPagesRequest,
  type UseLoadPagesOptions,
  useLoadPages,
} from "./use-load-pages.js";

interface Row {
  id: string;
  name?: string | undefined;
}

const rows = (...ids: string[]): Row[] => ids.map((id) => ({ id }));
const getId = (row: Row) => row.id;

function server() {
  const calls: (LoadPagesRequest & {
    give: (ids: string[] | Row[], cursor?: string | null) => Promise<void>;
    fail: () => Promise<void>;
  })[] = [];
  const load = vi.fn(
    (request: LoadPagesRequest) =>
      new Promise<LoadedPage<Row>>((resolve, reject) => {
        calls.push({
          ...request,
          give: (list, cursor) =>
            act(async () =>
              resolve({
                items: list.map((one) => (typeof one === "string" ? { id: one } : one)),
                cursor,
              }),
            ),
          fail: () => act(async () => reject(new Error("broken"))),
        });
      }),
  );
  const call = (index: number) => calls[index] as (typeof calls)[number];
  return { load, call };
}

function list(
  load: ReturnType<typeof server>["load"],
  options: Partial<UseLoadPagesOptions<Row>> = {},
  key: string | null = "all",
) {
  return renderHook(
    (props: { key: string | null }) => useLoadPages(props.key, load, { getId, ...options }),
    { initialProps: { key }, wrapper: StrictMode },
  );
}

const ids = (hook: ReturnType<typeof list>) => hook.result.current.items.map((row) => row.id);
const tick = () => act(async () => {});

const serverLoad = vi.fn();

function OnServer({ initial }: { initial?: LoadedPage<Row> | undefined }) {
  const { items, status } = useLoadPages("s", serverLoad, { getId, initial });
  return createElement("p", null, `${status} ${items.length}`);
}

function Orders({ load }: { load: ReturnType<typeof server>["load"] }) {
  const pages = useLoadPages("orders", load, { getId });
  return createElement(
    "div",
    null,
    createElement("button", { type: "button", onClick: () => void pages.reload() }, "Load anew"),
    createElement(LoadMore, {
      hasMore: pages.hasMore,
      loading: pages.status === "loading",
      error: pages.error,
      loaded: pages.items.length,
      onLoadMore: pages.loadMore,
    }),
  );
}

describe("useLoadPages", () => {
  it("loads page by page, without doubles, to an end", async () => {
    const { load, call } = server();
    const hook = list(load);
    // Under StrictMode the first request is ended and a second one asked.
    expect(load).toHaveBeenCalledTimes(2);
    expect(call(0).signal.aborted).toBe(true);
    expect(hook.result.current).toMatchObject({ status: "loading", items: [], hasMore: false });
    await call(1).give(["a", "b"], "2");
    expect(hook.result.current).toMatchObject({ status: "success", hasMore: true });
    act(() => {
      void hook.result.current.loadMore();
      void hook.result.current.loadMore();
    });
    expect(load).toHaveBeenCalledTimes(3);
    expect(call(2).cursor).toBe("2");
    expect(hook.result.current.loadingMore).toBe(true);
    await call(2).give([{ id: "b", name: "newer" }, { id: "c" }], "");
    expect(ids(hook)).toEqual(["a", "b", "c"]);
    expect(hook.result.current.items[1]?.name).toBe("newer");
    expect(hook.result.current).toMatchObject({ loadingMore: false, hasMore: false });
    await act(() => hook.result.current.loadMore());
    expect(load).toHaveBeenCalledTimes(3);
  });

  it("goes on past empty pages and pages of doubles, five times at most", async () => {
    let page = 0;
    const load = vi.fn(async () => {
      page += 1;
      return { items: page === 1 ? rows("a") : page % 2 ? rows("a") : [], cursor: String(page) };
    });
    const hook = renderHook(() => useLoadPages("empty", load, { getId }));
    await tick();
    expect(load).toHaveBeenCalledTimes(1);
    await act(() => hook.result.current.loadMore());
    expect(load).toHaveBeenCalledTimes(7);
    expect(hook.result.current.hasMore).toBe(true);
  });

  it("keeps the pages before when a later one fails, and tries it again", async () => {
    const { load, call } = server();
    const hook = list(load);
    await call(1).give(["a"], "2");
    act(() => void hook.result.current.loadMore());
    await call(2).give(["b"], "3");
    act(() => void hook.result.current.loadMore());
    await call(3).fail();
    expect(ids(hook)).toEqual(["a", "b"]);
    expect(hook.result.current).toMatchObject({ status: "error", loadingMore: false });
    act(() => hook.result.current.retry());
    expect(call(4).cursor).toBe("3");
    await call(4).fail();
    act(() => void hook.result.current.loadMore());
    expect(call(5).cursor).toBe("3");
    await call(5).give(["c"]);
    expect(ids(hook)).toEqual(["a", "b", "c"]);
    expect(hook.result.current).toMatchObject({ status: "success", error: undefined });
    act(() => hook.result.current.retry());
    expect(load).toHaveBeenCalledTimes(6);
  });

  it("tries a failed first page again, by retry and by loadMore", async () => {
    const { load, call } = server();
    const hook = list(load);
    await call(1).fail();
    // There is more: else Load More would say that this was all.
    expect(hook.result.current).toMatchObject({ status: "error", items: [], hasMore: true });
    act(() => void hook.result.current.loadMore());
    expect(hook.result.current).toMatchObject({ status: "loading", loadingMore: false });
    await call(2).fail();
    act(() => hook.result.current.retry());
    await call(3).give(["a"]);
    expect(hook.result.current).toMatchObject({ status: "success", hasMore: false });
    expect(ids(hook)).toEqual(["a"]);
  });

  it("offers another try in Load More when the first page or a reload fails", async () => {
    const { load, call } = server();
    render(createElement(Orders, { load }));
    await call(0).fail();
    act(() => screen.getByRole("button", { name: "Try again" }).click());
    await call(1).give(["a"], "2");
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    act(() => screen.getByRole("button", { name: "Load anew" }).click());
    await call(2).fail();
    act(() => screen.getByRole("button", { name: "Try again" }).click());
    expect(call(3).cursor).toBeUndefined();
  });

  it("keeps the old entries until the first new page is there", async () => {
    const { load, call } = server();
    const hook = list(load);
    await call(1).give(["a"], "2");
    act(() => void hook.result.current.loadMore());
    const done = vi.fn();
    act(() => void hook.result.current.reload().then(done));
    expect(call(2).signal.aborted).toBe(true);
    expect(ids(hook)).toEqual(["a"]);
    expect(hook.result.current).toMatchObject({ status: "loading", loadingMore: false });
    await act(() => Promise.resolve());
    act(() => void hook.result.current.loadMore());
    await call(3).give(["n"]);
    expect(ids(hook)).toEqual(["n"]);
    expect(done).toHaveBeenCalled();
    await call(2).give(["late"]);
    expect(ids(hook)).toEqual(["n"]);
  });

  it("begins anew with a new key, also in the middle of a page", async () => {
    const { load, call } = server();
    const hook = list(load);
    await call(1).give(["a"], "2");
    act(() => void hook.result.current.loadMore());
    const old = hook.result.current;
    hook.rerender({ key: "other" });
    expect(call(2).signal.aborted).toBe(true);
    expect(hook.result.current).toMatchObject({ items: [], status: "loading", hasMore: false });
    await call(3).give(["x"], "2");
    await call(2).give(["late"]);
    act(() => {
      old.prepend(rows("old"));
      old.update("x", { name: "old" });
      old.remove("x");
      old.retry();
      void old.loadMore();
      void old.reload();
    });
    expect(hook.result.current.items).toEqual([{ id: "x" }]);
    expect(load).toHaveBeenCalledTimes(4);
    hook.rerender({ key: null });
    expect(hook.result.current).toMatchObject({ items: [], status: "idle", hasMore: false });
    act(() => {
      hook.result.current.prepend(rows("a"));
      void hook.result.current.reload();
    });
    expect(hook.result.current.items).toEqual([]);
    expect(load).toHaveBeenCalledTimes(4);
  });

  it("is idle without a key from the start", () => {
    const { load } = server();
    const hook = list(load, {}, null);
    expect(hook.result.current).toMatchObject({ status: "idle", hasMore: false, items: [] });
    expect(load).not.toHaveBeenCalled();
  });

  it("adds on top, changes and removes, also with an answer on its way", async () => {
    const { load, call } = server();
    const hook = list(load);
    await call(1).give(["a", "b"], "2");
    act(() => void hook.result.current.loadMore());
    act(() => hook.result.current.prepend(rows("z", "b")));
    expect(ids(hook)).toEqual(["z", "b", "a"]);
    act(() => hook.result.current.update("a", { name: "Ada" }));
    act(() => hook.result.current.update("z", (row) => ({ ...row, name: "Zed" })));
    act(() => hook.result.current.remove("b"));
    await call(2).give(["b", "c"], "3");
    expect(hook.result.current.items).toEqual([
      { id: "z", name: "Zed" },
      { id: "a", name: "Ada" },
      { id: "c" },
    ]);
    // Put back by the app, it stays.
    act(() => hook.result.current.prepend(rows("b")));
    expect(ids(hook)).toEqual(["b", "z", "a", "c"]);
  });

  it("keeps what was put on top while it was loading anew, and not what was taken out", async () => {
    const { load, call } = server();
    const hook = list(load);
    await call(1).give(["a"]);
    act(() => hook.result.current.prepend(rows("before")));
    act(() => void hook.result.current.reload());
    act(() => hook.result.current.prepend(rows("new", "brief")));
    act(() => hook.result.current.remove("brief"));
    act(() => hook.result.current.remove("a"));
    await call(2).give(["a", "b"]);
    expect(ids(hook)).toEqual(["new", "b"]);
  });

  it("starts with a page that is there already, and loads from its cursor", async () => {
    const { load, call } = server();
    const hook = list(load, { initial: { items: rows("a"), cursor: "2" } });
    expect(load).not.toHaveBeenCalled();
    expect(hook.result.current).toMatchObject({ status: "success", hasMore: true });
    act(() => void hook.result.current.loadMore());
    expect(call(0).cursor).toBe("2");
    await call(0).give(["b"]);
    expect(ids(hook)).toEqual(["a", "b"]);
    hook.rerender({ key: "other" });
    expect(hook.result.current.items).toEqual([]);
    hook.rerender({ key: "all" });
    // The first page was for the first visit only.
    expect(load).toHaveBeenCalledTimes(3);
  });

  it("ends its request on unmount, and says nothing after", async () => {
    const { load, call } = server();
    const hook = list(load);
    const { reload } = hook.result.current;
    const done = vi.fn();
    hook.unmount();
    expect(call(1).signal.aborted).toBe(true);
    await act(() => reload().then(done));
    expect(load).toHaveBeenCalledTimes(2);
    expect(done).toHaveBeenCalled();
  });

  it("does nothing on a server, and draws what it was given there", () => {
    expect(renderToString(createElement(OnServer))).toBe("<p>loading 0</p>");
    expect(renderToString(createElement(OnServer, { initial: { items: rows("a") } }))).toBe(
      "<p>success 1</p>",
    );
    expect(serverLoad).not.toHaveBeenCalled();
  });
});

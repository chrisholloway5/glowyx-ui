import { act, render, renderHook, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import {
  addressField,
  readAddress,
  type UseAddressStateOptions,
  useAddressState,
  writeAddress,
} from "./use-address-state.js";

const statuses = ["open", "late", "done"] as const;
const fields = {
  q: addressField.text(),
  status: addressField.list([], { values: statuses }),
  page: addressField.integer(1),
  sort: addressField.choice(["due", "-due"], "due"),
};
const defaults = { q: "", status: [], page: 1, sort: "due" };

type Options = UseAddressStateOptions<typeof fields>;
const use = (options?: Options) =>
  renderHook((props: Options | undefined) => useAddressState(fields, props), {
    initialProps: options,
    wrapper: StrictMode,
  });
const go = (address: string) => history.replaceState(null, "", address);
const wait = (ms = 300) => act(() => vi.advanceTimersByTime(ms));
const goBack = (search: string) =>
  act(() => {
    // jsdom's own Back needs real time.
    go(search || location.pathname);
    window.dispatchEvent(new PopStateEvent("popstate"));
  });

function Page({ initial }: { initial?: string }) {
  const [{ q, page }] = useAddressState(fields, { initial });
  return <output>{`${q} ${page}`}</output>;
}

beforeEach(() => {
  vi.useFakeTimers();
  go("/orders");
});
afterEach(() => {
  vi.runAllTimers();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("readAddress and writeAddress", () => {
  it("reads each kind of field", () => {
    const all = {
      ...fields,
      from: addressField.day(),
      archived: addressField.flag(),
      team: addressField.choice(["north", "south"], null),
      size: addressField.custom({ w: 1 }, { parse: JSON.parse, format: JSON.stringify }),
    };
    const state = readAddress(
      all,
      '?q=a+b&status=late&status=open&page=3&sort=-due&from=2026-12-24&archived=1&team=south&size={"w":2}',
    );
    expectTypeOf(state.status).toEqualTypeOf<("open" | "late" | "done")[]>();
    expectTypeOf(state.team).toEqualTypeOf<"north" | "south" | null>();
    expectTypeOf(state.sort).toEqualTypeOf<"due" | "-due">();
    expectTypeOf(addressField.list([]).defaultValue).toEqualTypeOf<string[]>();
    expect(state).toEqual({
      q: "a b",
      status: ["late", "open"],
      page: 3,
      sort: "-due",
      from: "2026-12-24",
      archived: true,
      team: "south",
      size: { w: 2 },
    });
    expect(readAddress(all, writeAddress(all, state))).toEqual(state);
    expect(readAddress(fields, { q: "x", status: ["late"], page: undefined })).toEqual({
      ...defaults,
      q: "x",
      status: ["late"],
    });
  });

  it("falls back to the default for what is broken", () => {
    const size = addressField.custom(0, { parse: JSON.parse, format: String });
    expect(readAddress({ size }, "?size={")).toEqual({ size: 0 });
    expect(readAddress({ on: addressField.flag() }, "?on=toString")).toEqual({ on: false });
    expect(readAddress({ from: addressField.day() }, "?from=2026-02-30")).toEqual({ from: null });
    for (const page of ["-3", "0", "1.5", "two", "", "99999999999999999999"]) {
      expect(readAddress(fields, `?page=${page}&status=lost&sort=x`), page).toEqual(defaults);
    }
    expect(readAddress(fields, "?status=lost&status=late").status).toEqual(["late"]);
  });

  it("leaves out defaults, and says what is empty where the default isn't", () => {
    expect(writeAddress(fields, { page: 1, q: "" }, "?page=3&q=x")).toBe("");
    const others = {
      open: addressField.list(["a"]),
      on: addressField.flag(true),
      from: addressField.day("2026-01-01"),
    };
    const none = { open: [], on: false, from: null };
    const search = writeAddress(others, none);
    expect(search).toBe("?open=&on=0&from=");
    expect(readAddress(others, search)).toEqual(none);
  });

  it("leaves other parameters as they are, letter by letter", () => {
    const search = "?debug&utm=a%20b&page=-3&x[]=1";
    expect(writeAddress(fields, { q: "a&b, c" }, search)).toBe("?debug&utm=a%20b&x[]=1&q=a%26b,+c");
    expect(writeAddress(fields, { page: 2 }, "?page=5", { prefix: "team-" })).toBe(
      "?page=5&team-page=2",
    );
  });

  it("starts again at page 1 with a new filter, unless a page is named", () => {
    const options = { resets: { page: ["q", "status"] } } as const;
    expect(writeAddress(fields, { q: "x" }, "?page=5", options)).toBe("?q=x");
    expect(writeAddress(fields, { q: "x", page: 2 }, "?page=5", options)).toBe("?q=x&page=2");
    expect(writeAddress(fields, { q: "x" }, "?page=5&q=x", options)).toBe("?q=x&page=5");
  });
});

describe("useAddressState", () => {
  it("shows a change at once, writes it after a while, and keeps defaults out", () => {
    go("/orders?tab=mine#list");
    const { result } = use();
    expect(result.current[0]).toEqual(defaults);
    act(() => result.current[1]({ page: 2, sort: "due" }));
    expect(result.current[0].page).toBe(2);
    expect(location.search).toBe("?tab=mine");
    wait();
    expect(location.href).toContain("/orders?tab=mine&page=2#list");
    act(() => result.current[1]((last) => ({ page: last.page - 1 })));
    wait();
    expect(location.href).toContain("/orders?tab=mine#list");
  });

  it("writes once for twenty letters, and never for no change", () => {
    const { result } = use();
    const replace = vi.spyOn(history, "replaceState");
    for (const end of Array(20).keys()) {
      act(() => result.current[1]({ q: "a parcel for Ada Lovelace".slice(0, end + 1) }));
      wait(100);
    }
    wait();
    expect(replace).toHaveBeenCalledTimes(1);
    expect(location.search).toBe("?q=a+parcel+for+Ada+Lov");
    act(() => result.current[1]({ q: result.current[0].q, page: 1 }));
    wait();
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it("removes a broken value with the next write", () => {
    go("/orders?page=-3&status=lost");
    const { result } = use();
    expect(result.current[0]).toEqual(defaults);
    act(() => result.current[1]({ q: "x" }));
    wait();
    expect(location.search).toBe("?q=x");
  });

  it("adds an entry with push, and what was typed before stays in the old one", () => {
    const { result } = use();
    const push = vi.spyOn(history, "pushState");
    const replace = vi.spyOn(history, "replaceState");
    act(() => result.current[1]({ q: "oak" }));
    act(() => result.current[1]({ status: ["late"] }, { history: "push" }));
    expect(String(replace.mock.calls[0]?.[2])).toMatch(/\?q=oak$/);
    expect(String(push.mock.calls[0]?.[2])).toMatch(/\?q=oak&status=late$/);
    act(() => result.current[1]({ status: ["late"] }, { history: "push" }));
    expect(push).toHaveBeenCalledTimes(1);
    goBack("?q=oak");
    expect(result.current[0]).toEqual({ ...defaults, q: "oak" });
  });

  it("forgets what wasn't written yet on Back", () => {
    const { result } = use();
    act(() => result.current[1]({ q: "oak" }));
    goBack("?q=elm");
    expect(result.current[0].q).toBe("elm");
    wait();
    expect(location.search).toBe("?q=elm");
  });

  it("writes before a link is followed, and nothing on the next page", () => {
    const { result, unmount } = use();
    act(() => result.current[1]({ q: "oak" }));
    act(() => document.body.click());
    expect(location.search).toBe("?q=oak");
    act(() => result.current[1]({ q: "oaks" }));
    unmount();
    history.pushState(null, "", "/customers");
    wait();
    expect(location.search).toBe("");
  });

  it("keeps two hooks apart by prefix, and two with the same fields together", () => {
    const left = use({ prefix: "left-" });
    const right = use({ prefix: "right-" });
    const same = use({ prefix: "left-" });
    act(() => left.result.current[1]({ page: 2 }));
    act(() => right.result.current[1]({ page: 3 }));
    expect(same.result.current[0].page).toBe(2);
    expect(right.result.current[0].page).toBe(3);
    wait();
    expect(location.search).toBe("?left-page=2&right-page=3");
  });

  it("hands on the same state and the same list until they change", () => {
    go("/orders?status=late");
    const { result, rerender } = use();
    const [state, setState] = result.current;
    rerender({});
    expect(result.current[0]).toBe(state);
    act(() => setState({ page: 2 }));
    expect(result.current[0]).not.toBe(state);
    expect(result.current[0].status).toBe(state.status);
    expect(result.current[1]).toBe(setState);
  });

  it("leaves the writing to a router, and shows the change until the router is there", () => {
    const navigate = vi.fn();
    const { result } = use({ navigate, resets: { page: ["q"] } });
    act(() => result.current[1]({ page: 2 }, { history: "push" }));
    expect(navigate).toHaveBeenLastCalledWith("?page=2", "push");
    expect(result.current[0].page).toBe(2);
    history.pushState(null, "", "?page=2");
    act(() => result.current[1]({ q: "x" }));
    expect(result.current[0]).toMatchObject({ q: "x", page: 1 });
    wait();
    expect(navigate).toHaveBeenLastCalledWith("?q=x", "replace");
    expect(navigate).toHaveBeenCalledTimes(2);
    goBack("");
    expect(result.current[0]).toEqual(defaults);
  });

  it("doesn't bring back what a router has written, once the address is as before", () => {
    const navigate = (search: string) => go(search || location.pathname);
    const { result, rerender } = use({ navigate });
    act(() => result.current[1]({ q: "oak" }));
    wait();
    rerender({ navigate });
    expect(result.current[0].q).toBe("oak");
    // A link "Clear", which the router follows without a step in the history.
    go("/orders");
    rerender({ navigate });
    expect(result.current[0].q).toBe("");
  });

  it("tries again when the browser refuses", () => {
    const { result } = use();
    const replace = vi.spyOn(history, "replaceState").mockImplementationOnce(() => {
      throw new DOMException("Too many calls", "SecurityError");
    });
    act(() => result.current[1]({ q: "oak" }));
    wait();
    expect(result.current[0].q).toBe("oak");
    wait(2000);
    expect(replace).toHaveBeenCalledTimes(2);
    expect(location.search).toBe("?q=oak");
  });

  it("keeps the entry's state, without the mark by which Next.js knows its own", () => {
    history.replaceState({ key: "a", __NA: true }, "", "/orders");
    const { result } = use();
    act(() => result.current[1]({ q: "oak" }));
    wait();
    expect(history.state).toEqual({ key: "a" });
  });

  it("begins as the server did with initial, and then follows the address", async () => {
    go("/orders?q=oak&page=2");
    for (const [initial, html] of [
      ["?q=oak&page=2", "oak 2"],
      ["", " 1"],
    ] as const) {
      const container = document.createElement("div");
      container.innerHTML = renderToString(<Page initial={initial} />);
      expect(container.textContent).toBe(html);
      const onRecoverableError = vi.fn();
      const root = await act(async () =>
        hydrateRoot(container, <Page initial={initial} />, { onRecoverableError }),
      );
      expect(onRecoverableError).not.toHaveBeenCalled();
      expect(container.textContent).toBe("oak 2");
      act(() => root.unmount());
    }
    render(<Page />);
    expect(screen.getByRole("status")).toHaveTextContent("oak 2");
  });
});

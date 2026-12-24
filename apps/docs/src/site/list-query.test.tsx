// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useListQuery } from "./list-query";

const names = ["kind", "trade"];
const start = (address = "/docs/blocks/", state: unknown = null) => {
  history.replaceState(state, "", address);
  return renderHook(() => useListQuery(names));
};
function Words() {
  return <p>{useListQuery(names)[0].q || "none"}</p>;
}
const at = () => `${location.pathname}${location.search}${location.hash}`;
const wait = (time = 400) => act(() => vi.advanceTimersByTime(time));

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("scrollTo", ({ top }: { top: number }) => vi.stubGlobal("scrollY", top));
  vi.stubGlobal("scrollY", 0);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useListQuery", () => {
  it("is empty on the server", () => {
    history.replaceState(null, "", "/docs/blocks/?q=price");
    expect(renderToString(<Words />)).toBe("<p>none</p>");
  });

  it("reads the address, and only the names it was given", () => {
    const { result } = start("/docs/blocks/?q=price%20list&kind=pricing&trade=&other=1");
    expect(result.current[0]).toEqual({
      q: "price list",
      values: { kind: "pricing" },
      shown: 0,
    });
  });

  it("changes at once, and the address a moment later", () => {
    const { result } = start("/docs/blocks/?other=1#more");
    act(() => result.current[1]({ q: "pri" }));
    act(() => result.current[1]({ q: "price", values: { kind: "pricing" } }));
    expect(result.current[0]).toEqual({ q: "price", values: { kind: "pricing" }, shown: 0 });
    expect(at()).toBe("/docs/blocks/?other=1#more");
    wait();
    expect(at()).toBe("/docs/blocks/?other=1&q=price&kind=pricing#more");
  });

  it("merges values by name, takes an empty one away, and shows as many as at first again", () => {
    const { result } = start("/docs/blocks/?kind=pricing");
    act(() => result.current[1]({ shown: 48 }));
    act(() => result.current[1]({ values: { trade: "food" } }));
    expect(result.current[0]).toEqual({
      q: "",
      values: { kind: "pricing", trade: "food" },
      shown: 0,
    });
    act(() => result.current[1]({ values: { kind: "", trade: "" } }));
    wait();
    expect(at()).toBe("/docs/blocks/");
  });

  it("keeps the number shown and the place in the history's entry, beside what others keep there", () => {
    const { result } = start("/docs/blocks/", { theirs: 1 });
    act(() => result.current[1]({ shown: 72 }));
    vi.stubGlobal("scrollY", 1234);
    // A link is followed before the moment has passed.
    act(() => document.body.click());
    expect(history.state).toMatchObject({ theirs: 1, glowyxList: { shown: 72, top: 1234 } });
  });

  it("gives them back to whoever returns", () => {
    const { result } = start("/docs/blocks/?q=price", { glowyxList: { shown: 72, top: 900 } });
    expect(result.current[0]).toMatchObject({ q: "price", shown: 72 });
    expect(scrollY).toBe(900);
  });

  it("follows a link to the same page with other words", () => {
    const { result } = start("/docs/blocks/?q=price");
    act(() => history.pushState(null, "", "/docs/blocks/?q=form"));
    wait(600);
    expect(result.current[0].q).toBe("form");
  });

  it("lets a page that was left alone", () => {
    const { result, unmount } = start();
    act(() => result.current[1]({ q: "price" }));
    history.pushState(null, "", "/docs/fonts/");
    unmount();
    wait();
    expect(at()).toBe("/docs/fonts/");
  });
});

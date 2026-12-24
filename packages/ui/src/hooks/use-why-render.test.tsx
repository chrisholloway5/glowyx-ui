import { renderHook } from "@testing-library/react";
import { createElement, StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useWhyRender, type WhyRenderChange } from "./use-why-render.js";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

type Values = Record<string, unknown>;

/** Renders with each of the values in turn, and gives the last line and its changes. */
function lastOf(...renders: Values[]) {
  const log = vi.fn<(line: string, changes: readonly WhyRenderChange[]) => void>();
  const { rerender } = renderHook((values: Values) => useWhyRender("Row", values, { log }), {
    initialProps: renders[0] as Values,
  });
  for (const values of renders.slice(1)) rerender(values);
  const [line, changes] = log.mock.lastCall ?? [];
  return { line, changes, calls: log.mock.calls.length };
}
const change = (from: unknown, to: unknown, name = "x") =>
  lastOf({ [name]: from }, { [name]: to }).changes?.[0];

describe("useWhyRender", () => {
  it("writes one line to the console for each render, with both values", () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const { rerender } = renderHook((values: Values) => useWhyRender("Row", values), {
      initialProps: { open: false, title: "Tea", size: 1 } as Values,
    });
    rerender({ open: true, title: "Tea", count: 2 });
    expect(info.mock.calls).toEqual([
      ["Row, render 1: the first one"],
      ["Row, render 2: open false → true; size 1 → undefined; count undefined → 2"],
    ]);
  });

  it("says so when nothing named changed, also when the same object comes again", () => {
    const props = { a: 1 };
    const { line, changes, calls } = lastOf(props, props);
    expect(calls).toBe(2);
    expect(line).toMatch(/^Row, render 2: nothing you named has changed.*context or the parent$/);
    expect(changes).toEqual([]);
  });

  it("marks what is new and equal", () => {
    const make = () => ({ a: [1, { b: new Date(0) }], c: new Map([["k", new Set([1])]]) });
    expect(change(make(), make())).toEqual({
      name: "x",
      kind: "same",
      text: "new object, same content",
    });
    expect(change([1], [1])?.text).toBe("new array, same content");
    const handler = () => () => 1;
    expect(change(handler(), handler())?.text).toBe("new function, same code");
    expect(change({ on: handler() }, { on: handler() })?.text).toBe(
      "new object, same but for new functions in it",
    );
    const icon = () => createElement("b", { title: "Hot" }, "!");
    expect(change(icon(), icon())?.text).toBe("new element, same content");
  });

  it("names the place inside that differs", () => {
    const user = (city: string) => ({ name: "Ann", address: { city } });
    expect(change(user("Bath"), user("York"), "user")).toEqual({
      name: "user.address.city",
      kind: "changed",
      text: '"Bath" → "York"',
    });
    expect(change([1, 2], [1, 2, 3])).toMatchObject({ name: "x.length", text: "2 → 3" });
    expect(change({ a: 1 }, { a: 1, b: 2 })).toMatchObject({ name: "x.b", text: "undefined → 2" });
  });

  it("writes every kind of value in a few words", () => {
    class Order {}
    const long = "a".repeat(100);
    expect(change(null, { a: 1, b: { c: 1 }, d: [1, 2], e: 1 })?.text).toBe(
      "null → { a: 1, b: {…}, d: [2], … }",
    );
    expect(change([], long)?.text).toBe(`[] → "${"a".repeat(40)}…"`);
    expect(change(new Order(), new Order())?.text).toBe("another Order");
    expect(change(Number.NaN, 1n)?.text).toBe("NaN → 1n");
    expect(change(createElement("a"), new Date(Number.NaN))?.text).toBe("<a> → no valid date");
    expect(change({}, Object.create(null))?.text).toBe("another {}");
    expect(change(Symbol("s"), new Map())?.text).toBe("Symbol(s) → Map of 0");
  });

  it("goes round circles, and gives up on what is too long or too deep", () => {
    const circle = () => {
      const node: Values = { a: 1 };
      node.self = node;
      return node;
    };
    expect(change(circle(), circle())?.kind).toBe("same");
    const list = () => Array.from({ length: 100_000 }, (_, id) => ({ id }));
    expect(change(list(), list())).toMatchObject({
      kind: "unknown",
      text: "new array, too large to compare",
    });
    const deep = (end: number) => ({ a: { b: { c: { d: { e: end } } } } });
    expect(change(deep(1), deep(2))?.kind).toBe("unknown");
    const four = (end: number) => ({ a: { b: { c: { d: end } } } });
    expect(change(four(1), four(2))?.name).toBe("x.a.b.c.d");
  });

  it("survives a getter that throws", () => {
    const trap = () => ({
      get now() {
        throw new Error("not here");
      },
    });
    for (const [from, to] of [
      [trap(), trap()],
      [trap(), null],
      [null, trap()],
    ]) {
      expect(change(from, to)).toMatchObject({ kind: "unknown", text: "can't be read" });
    }
  });

  it("writes secrets as dots, wherever they are", () => {
    expect(change("a1", "b2", "password")?.text).toBe("•••• → ••••");
    expect(change({ apiKey: "a1" }, { apiKey: "b2" })?.text).toBe("•••• → ••••");
    expect(change(null, { accessToken: "a1" })?.text).toBe("null → { accessToken: •••• }");
    const map = (value: string) => new Map([["password", value]]);
    expect(change(map("a1"), map("b2"))).toMatchObject({ name: "x.password", text: "•••• → ••••" });
    expect(change("a", "b", "compass")?.text).toBe('"a" → "b"');
  });

  it("writes one line for a render in StrictMode", () => {
    const log = vi.fn();
    const { rerender } = renderHook((values: Values) => useWhyRender("Row", values, { log }), {
      initialProps: { a: 1 },
      wrapper: StrictMode,
    });
    expect(log).toHaveBeenCalledTimes(1);
    rerender({ a: 2 });
    expect(log.mock.calls.map(([line]) => line)).toEqual([
      "Row, render 1: the first one",
      "Row, render 2: a 1 → 2",
    ]);
  });

  it("is silent in production, but for a log of your own", () => {
    vi.stubEnv("NODE_ENV", "production");
    const info = vi.spyOn(console, "info");
    renderHook(() => useWhyRender("Row", { a: 1 })).rerender();
    expect(info).not.toHaveBeenCalled();
    expect(lastOf({ a: 1 }, { a: 2 }).line).toBe("Row, render 2: a 1 → 2");
  });
});

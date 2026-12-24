import { act, renderHook } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { type Breakpoint, useBreakpoint, useBreakpointValue } from "./use-breakpoint.js";

/** A window of a width in px that a test sets. */
let resize: (width: number) => void;
let asked: Set<string>;

beforeEach(() => {
  let width = 1000;
  asked = new Set();
  const lists = new Map<string, { matches: boolean; tell: Set<() => void> }>();
  const matches = (query: string) => {
    const [, size = "", unit] = /([\d.]+)(\w+)/.exec(query) ?? [];
    return width >= Number(size) * (unit === "px" ? 1 : 16);
  };
  vi.stubGlobal("matchMedia", (query: string) => {
    const list = lists.get(query) ?? { matches: matches(query), tell: new Set() };
    lists.set(query, list);
    asked.add(query);
    return {
      get matches() {
        return matches(query);
      },
      media: query,
      addEventListener: (_: string, listener: () => void) => list.tell.add(listener),
      removeEventListener: (_: string, listener: () => void) => list.tell.delete(listener),
    };
  });
  resize = (next) => {
    width = next;
    // As a browser does it: all lists know the new width before the first is told.
    const changed = [...lists].filter(([query, list]) => list.matches !== matches(query));
    for (const [query, list] of changed) list.matches = matches(query);
    act(() => {
      for (const [, list] of changed) for (const listener of [...list.tell]) listener();
    });
  };
});
afterEach(() => {
  vi.unstubAllGlobals();
});

function watch<T>(hook: () => T) {
  const answers: T[] = [];
  const { result } = renderHook(() => {
    const answer = hook();
    answers.push(answer);
    return answer;
  });
  return { result, answers };
}

const Name = () => <p>{useBreakpoint({ server: "lg" })}</p>;
const Value = () => <p>{useBreakpointValue({ base: 1, sm: 2, xl: 4 }, { server: "lg" })}</p>;

describe("useBreakpoint", () => {
  it("gives the largest width reached", () => {
    const { result } = watch(() => useBreakpoint());
    expectTypeOf(result.current).toEqualTypeOf<Breakpoint>();
    const names = [320, 640, 767, 768, 1024, 1280, 5000].map((width) => {
      resize(width);
      return result.current;
    });
    expect(names).toEqual(["base", "sm", "sm", "md", "lg", "xl", "2xl"]);
  });

  it("renders once for a border crossed, and not in between", () => {
    const { answers } = watch(() => useBreakpoint());
    for (const width of [990, 900, 800, 770]) resize(width);
    expect(answers).toEqual(["md"]);
    resize(1300);
    expect(answers).toEqual(["md", "xl"]);
  });

  it("takes widths of one's own, in any order, whose names are the type", () => {
    const { result } = watch(() =>
      useBreakpoint({ breakpoints: { desk: "70em", tablet: "600px" }, server: "desk" }),
    );
    expectTypeOf(result.current).toEqualTypeOf<"base" | "desk" | "tablet">();
    expect(result.current).toBe("tablet");
    resize(1120);
    expect(result.current).toBe("desk");
    // @ts-expect-error: no such name
    const wrong = () => useBreakpoint({ breakpoints: { tablet: "600px" }, server: "phone" });
    expect(wrong).toBeTypeOf("function");
  });

  it("has the server's name until it is hydrated", async () => {
    const box = document.createElement("div");
    box.innerHTML = renderToString(<Name />);
    expect(box).toHaveTextContent("lg");
    const onRecoverableError = vi.fn();
    const root = await act(async () => hydrateRoot(box, <Name />, { onRecoverableError }));
    expect(box).toHaveTextContent("md");
    expect(onRecoverableError).not.toHaveBeenCalled();
    act(() => root.unmount());
  });
});

describe("useBreakpointValue", () => {
  it("falls back to the next smaller name with a value", () => {
    const { result } = watch(() => useBreakpointValue({ base: 1, sm: undefined, md: 2, xl: 4 }));
    expectTypeOf(result.current).toEqualTypeOf<number>();
    const values = [320, 700, 768, 1100, 1300, 2000].map((width) => {
      resize(width);
      return result.current;
    });
    expect(values).toEqual([1, 1, 2, 2, 4, 4]);
  });

  it("counts 0, null and false as values", () => {
    const { result } = watch(() =>
      useBreakpointValue<number | null | false>({ base: 3, sm: 0, md: null, lg: false }),
    );
    expect(result.current).toBeNull();
    resize(700);
    expect(result.current).toBe(0);
    resize(1100);
    expect(result.current).toBe(false);
  });

  it("asks and renders only for the widths it names", () => {
    const { answers } = watch(() => useBreakpointValue({ base: 1, xl: 4 }));
    resize(500);
    expect(answers).toEqual([1]);
    expect([...asked]).toEqual(["(min-width: 80rem)"]);
  });

  it("follows other values without a resize", () => {
    const { result, rerender } = renderHook(({ md }) => useBreakpointValue({ base: 1, md }), {
      initialProps: { md: 2 as number | undefined },
    });
    rerender({ md: 3 });
    expect(result.current).toBe(3);
    rerender({ md: undefined });
    expect(result.current).toBe(1);
  });

  it("takes widths of one's own, and only their names", () => {
    const own = { tablet: "600px", desk: "70rem" };
    const { result } = watch(() =>
      useBreakpointValue({ base: "a", tablet: "b" }, { breakpoints: own }),
    );
    expectTypeOf(result.current).toEqualTypeOf<string>();
    expect(result.current).toBe("b");
    // @ts-expect-error: no such name
    const wrong = () => useBreakpointValue({ base: "a", phone: "b" }, { breakpoints: own });
    // @ts-expect-error: nor here
    const alsoWrong = () => useBreakpointValue({ base: 1, medium: 2 });
    expect([wrong, alsoWrong]).toHaveLength(2);
  });

  it("gives a server the value for its name, or the next smaller one", () => {
    expect(renderToString(<Value />)).toBe("<p>2</p>");
  });
});

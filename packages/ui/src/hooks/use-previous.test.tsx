import { renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { type UsePreviousOptions, usePrevious } from "./use-previous.js";

function follow<T>(first: T, options?: UsePreviousOptions<T>, strict = false) {
  const { result, rerender } = renderHook((value: T) => usePrevious(value, options), {
    initialProps: first,
    ...(strict && { wrapper: StrictMode }),
  });
  return (...values: T[]) => {
    for (const value of values) rerender(value);
    return result.current;
  };
}

function Price() {
  return <p>{usePrevious(40, { initial: 38 })}</p>;
}

describe("usePrevious", () => {
  it("is undefined, or initial, until the first change", () => {
    expect(follow(1)()).toBeUndefined();
    const price = follow(1, { initial: 0 });
    expect(price()).toBe(0);
    expect(price(2)).toBe(1);
  });

  it.each([false, true])("is the value before the last change, StrictMode %s", (strict) => {
    const price = follow(1, undefined, strict);
    expect(price(2)).toBe(1);
    // Rendered again for another reason.
    expect(price(2, 2)).toBe(1);
    expect(price(1)).toBe(2);
  });

  it("has the new answer in the render of the change, and commits once", () => {
    const committed: (number | undefined)[] = [];
    const { rerender } = renderHook(
      (value: number) => {
        const previous = usePrevious(value);
        return { ref: committed.push(previous) };
      },
      { initialProps: 1 },
    );
    rerender(2);
    // The pass that found the change says the same as the one that React then keeps.
    expect(committed).toEqual([undefined, 1, 1]);
  });

  it("takes NaN for equal to itself", () => {
    expect(follow(1)(Number.NaN, Number.NaN)).toBe(1);
  });

  it("lets isEqual say that a new object is no change", () => {
    const isEqual = (a: { id: number }, b: { id: number }) => a.id === b.id;
    const user = follow({ id: 1 }, { isEqual });
    expect(user({ id: 1 })).toBeUndefined();
    expect(user({ id: 2 }, { id: 2 })).toEqual({ id: 1 });
  });

  it("gives the first of several equal objects", () => {
    const isEqual = (a: { id: number }, b: { id: number }) => a.id === b.id;
    const [ada, adaAgain, grace] = [{ id: 1 }, { id: 1 }, { id: 2 }];
    expect(follow(ada, { isEqual })(adaAgain, grace)).toBe(ada);
  });

  it("stops at a new object in each render, as the page says", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { rerender } = renderHook(() => usePrevious({ id: 1 }));
    expect(() => rerender()).toThrow(/Too many re-renders/);
    error.mockRestore();
  });

  it("keeps a function as a value, and doesn't call it", () => {
    const [first, second] = [vi.fn(), vi.fn()];
    expect(follow(first)(second)).toBe(first);
    expect(first).not.toHaveBeenCalled();
    expect(second).not.toHaveBeenCalled();
  });

  it("is initial on a server", () => {
    expect(renderToString(<Price />)).toBe("<p>38</p>");
  });

  it("is never undefined for TypeScript when there is an initial value", () => {
    const { result: sure } = renderHook(() => usePrevious(1, { initial: 0 }));
    expectTypeOf(sure.current).toEqualTypeOf<number>();
    const { result: unsure } = renderHook(() => usePrevious(1));
    expectTypeOf(unsure.current).toEqualTypeOf<number | undefined>();
  });
});

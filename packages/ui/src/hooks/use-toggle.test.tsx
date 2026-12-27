import { act, render, renderHook, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { useToggle } from "./use-toggle.js";

const views = ["list", "board", "calendar"] as const;

function Details() {
  const [open, toggle] = useToggle();
  return (
    <button type="button" aria-expanded={open} onClick={toggle}>
      Details
    </button>
  );
}

describe("useToggle", () => {
  it("turns on and off, and ignores the event it is given", () => {
    render(<Details />, { wrapper: StrictMode });
    const button = screen.getByRole("button", { expanded: false });
    act(() => button.click());
    expect(button).toHaveAttribute("aria-expanded", "true");
    act(() => button.click());
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("turns twice for two calls in one handler", () => {
    const { result } = renderHook(() => useToggle(true));
    act(() => {
      result.current[1]();
      result.current[1]();
    });
    expect(result.current[0]).toBe(true);
    const list = renderHook(() => useToggle(views)).result;
    act(() => {
      list.current[1]();
      list.current[1]();
    });
    expect(list.current[0]).toBe("calendar");
  });

  it("goes round a list that is written in the render", () => {
    const { result } = renderHook(() => useToggle(["list", "board", "calendar"]));
    const seen = [result.current[0]];
    for (let i = 0; i < 3; i++) {
      act(() => result.current[1]());
      seen.push(result.current[0]);
    }
    expect(seen).toEqual(["list", "board", "calendar", "list"]);
  });

  it("begins with the value that is named", () => {
    const { result } = renderHook(() => useToggle(views, "calendar"));
    expect(result.current[0]).toBe("calendar");
    // null is a value like any other.
    expect(renderHook(() => useToggle(["asc", "desc", null], null)).result.current[0]).toBeNull();
  });

  it("sets a value, or works it out from the last", () => {
    const { result } = renderHook(() => useToggle(views));
    act(() => result.current[2]("board"));
    expect(result.current[0]).toBe("board");
    act(() => result.current[2]((last) => (last === "board" ? "calendar" : last)));
    expect(result.current[0]).toBe("calendar");
  });

  it("keeps the identity of both functions", () => {
    const { result } = renderHook(() => useToggle(["a", "b"]));
    const [, next, setValue] = result.current;
    act(() => next());
    expect(result.current[1]).toBe(next);
    expect(result.current[2]).toBe(setValue);
  });

  it("keeps a value that left the list, and goes to the first next", () => {
    const { result, rerender } = renderHook((list: string[]) => useToggle(list), {
      initialProps: ["list", "board", "calendar"],
    });
    act(() => result.current[1]());
    rerender(["list", "calendar"]);
    expect(result.current[0]).toBe("board");
    act(() => result.current[1]());
    expect(result.current[0]).toBe("list");
    rerender([]);
    act(() => result.current[1]());
    expect(result.current[0]).toBe("list");
  });

  it("stays put with one value, and says what is wrong with none", () => {
    const { result } = renderHook(() => useToggle(["only"]));
    act(() => result.current[1]());
    expect(result.current[0]).toBe("only");
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useToggle([]))).toThrow(/empty list/);
    error.mockRestore();
  });

  it("knows the values of a list by name", () => {
    const { result } = renderHook(() => useToggle(["list", "board"]));
    expectTypeOf(result.current[0]).toEqualTypeOf<"list" | "board">();
    const { result: on } = renderHook(() => useToggle(false));
    expectTypeOf(on.current[0]).toEqualTypeOf<boolean>();
    expectTypeOf(on.current[1]).toEqualTypeOf<() => void>();
  });

  it("reads the first value once, and goes on from the present value", () => {
    const { result, rerender } = renderHook((first: boolean) => useToggle(first), {
      initialProps: true,
    });
    expect(result.current[0]).toBe(true);
    rerender(false);
    expect(result.current[0]).toBe(true);
    act(() => result.current[1]());
    expect(result.current[0]).toBe(false);

    const { result: named, rerender: rerenderNamed } = renderHook(
      (initial: "list" | "board" | "calendar") => useToggle(views, initial),
      { initialProps: "calendar" },
    );
    expect(named.current[0]).toBe("calendar");
    rerenderNamed("board");
    expect(named.current[0]).toBe("calendar");
    act(() => named.current[1]());
    expect(named.current[0]).toBe("list");
  });

  it("doesn't let a slip of the pen in the first value become one of the list", () => {
    // @ts-expect-error: "bord" isn't in the list
    const { result } = renderHook(() => useToggle(["list", "board"], "bord"));
    // What isn't in the list goes to the first next, as for a value that left it.
    act(() => result.current[1]());
    expect(result.current[0]).toBe("list");
  });
});

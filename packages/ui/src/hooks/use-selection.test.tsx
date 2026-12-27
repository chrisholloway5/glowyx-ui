import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { StrictMode, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { useSelection } from "./use-selection.js";

/** A selection the owner holds, to compare with one the hook keeps itself. */
function useControlled(ids: string[]) {
  const [value, setValue] = useState<string[]>([]);
  return useSelection({ ids, value, onValueChange: setValue });
}

function Page() {
  const selection = useSelection({ ids: ["a", "b"], defaultValue: ["a"] });
  return <p>{selection.count}</p>;
}

describe("useSelection", () => {
  it("starts with what it is given, and with nothing when given none", () => {
    expect(renderHook(() => useSelection({ ids: ["a", "b"] })).result.current.value).toEqual([]);
    expect(
      renderHook(() => useSelection({ ids: ["a", "b"], defaultValue: ["b"] })).result.current.value,
    ).toEqual(["b"]);
  });

  it("gives its first value on a server and doesn't throw", () => {
    expect(renderToString(<Page />)).toContain("1");
  });

  it("works in StrictMode, where effects run twice", () => {
    const { result } = renderHook(() => useSelection({ ids: ["a", "b"] }), {
      wrapper: StrictMode,
    });
    act(() => result.current.toggle("a"));
    expect(result.current.value).toEqual(["a"]);
    expect(result.current.all).toBe("some");
  });

  it("keeps the identity of every function it returns", () => {
    const { result, rerender } = renderHook(() => useSelection({ ids: ["a", "b"] }));
    const first = result.current;
    rerender();
    expect(result.current.toggle).toBe(first.toggle);
    expect(result.current.selectAll).toBe(first.selectAll);
    expect(result.current.clear).toBe(first.clear);
    expect(result.current.has).toBe(first.has);
    expect(result.current.itemProps).toBe(first.itemProps);
  });

  it("keeps the order in which things were chosen", () => {
    const { result } = renderHook(() => useSelection({ ids: ["a", "b", "c"] }));
    act(() => result.current.toggle("c"));
    act(() => result.current.toggle("a"));
    act(() => result.current.toggle("b"));
    expect(result.current.value).toEqual(["c", "a", "b"]);
  });

  it("a range follows the order on screen", () => {
    const { result, rerender } = renderHook((ids: string[]) => useSelection({ ids }), {
      initialProps: ["a", "b", "c", "d"],
    });
    act(() => result.current.toggle("b"));
    act(() => result.current.toggle("d", { range: true }));
    expect(result.current.value).toEqual(["b", "c", "d"]);

    // After a sort the stretch goes by the order now on screen, and unchooses on the way.
    rerender(["d", "c", "b", "a"]);
    act(() => result.current.toggle("d"));
    act(() => result.current.toggle("b", { range: true }));
    expect(result.current.value).toEqual([]);
  });

  it("a range works with Shift and Space, which reaches the checkbox event", () => {
    const { result } = renderHook(() => useSelection({ ids: ["a", "b", "c"] }));
    act(() => result.current.itemProps("a").onCheckedChange(true, { shiftKey: false }));
    act(() => result.current.itemProps("c").onCheckedChange(true, { shiftKey: true }));
    expect(result.current.value).toEqual(["a", "b", "c"]);
  });

  it("forgets the start of a range when it leaves the ids", () => {
    const { result, rerender } = renderHook((ids: string[]) => useSelection({ ids }), {
      initialProps: ["a", "b", "c"],
    });
    act(() => result.current.toggle("a"));
    rerender(["b", "c"]);
    act(() => result.current.toggle("c", { range: true }));
    // The start is gone, so the range is this id alone.
    expect(result.current.value).toEqual(["a", "c"]);
  });

  it("the header is none, some or every for the ids in view", () => {
    const { result, rerender } = renderHook((ids: string[]) => useSelection({ ids }), {
      initialProps: ["a", "b", "c"],
    });
    expect(result.current.all).toBe("none");
    act(() => result.current.toggle("a"));
    expect(result.current.all).toBe("some");
    act(() => result.current.selectAll());
    expect(result.current.all).toBe("every");
    rerender(["a"]);
    expect(result.current.all).toBe("every");
    rerender([]);
    expect(result.current.all).toBe("none");
  });

  it("an empty list gives none, not every", () => {
    const { result } = renderHook(() => useSelection({ ids: [] }));
    expect(result.current.all).toBe("none");
    expect(result.current.count).toBe(0);
    act(() => result.current.selectAll());
    expect(result.current.value).toEqual([]);
  });

  it("a filtered id stays chosen, and count tells the whole", () => {
    const { result, rerender } = renderHook((ids: string[]) => useSelection({ ids }), {
      initialProps: ["a", "b", "c"],
    });
    act(() => result.current.toggle("b"));
    rerender(["a", "c"]);
    expect(result.current.value).toEqual(["b"]);
    expect(result.current.count).toBe(1);
    expect(result.current.all).toBe("none");
    expect(result.current.has("b")).toBe(true);
  });

  it("disabled ids are never chosen", () => {
    const { result } = renderHook(() =>
      useSelection({ ids: ["a", "b", "c"], isDisabled: (id) => id === "b" }),
    );
    act(() => result.current.toggle("a"));
    act(() => result.current.toggle("c", { range: true }));
    expect(result.current.value).toEqual(["a", "c"]);
    act(() => result.current.toggle("b"));
    expect(result.current.value).toEqual(["a", "c"]);
    act(() => result.current.clear());
    act(() => result.current.selectAll());
    expect(result.current.value).toEqual(["a", "c"]);
  });

  it("max holds in a range", () => {
    const { result } = renderHook(() => useSelection({ ids: ["a", "b", "c", "d"], max: 2 }));
    act(() => result.current.toggle("a"));
    act(() => result.current.toggle("c", { range: true }));
    // The range stops when it is full: b comes in, c is refused.
    expect(result.current.value).toEqual(["a", "b"]);
    expect(result.current.count).toBe(2);
  });

  it("selectAll adds what is in view, and pressing it again takes that away", () => {
    const { result } = renderHook(() => useSelection({ ids: ["a", "b"] }));
    act(() => result.current.selectAll());
    expect(result.current.value).toEqual(["a", "b"]);
    act(() => result.current.selectAll());
    expect(result.current.value).toEqual([]);
  });

  it("clear unchooses everything, the ids out of view too", () => {
    const { result, rerender } = renderHook((ids: string[]) => useSelection({ ids }), {
      initialProps: ["a", "b"],
    });
    act(() => result.current.toggle("a"));
    rerender(["b"]);
    act(() => result.current.clear());
    expect(result.current.value).toEqual([]);
  });

  it("itemProps and allProps say what the checkboxes need", () => {
    const { result } = renderHook(() =>
      useSelection({ ids: ["a", "b"], isDisabled: (id) => id === "b" }),
    );
    act(() => result.current.toggle("a"));
    const row = result.current.itemProps("a");
    expect(row.checked).toBe(true);
    expect(row.disabled).toBe(false);
    const locked = result.current.itemProps("b");
    expect(locked.checked).toBe(false);
    expect(locked.disabled).toBe(true);

    expect(result.current.allProps.checked).toBe(false);
    expect(result.current.allProps.indeterminate).toBe(true);
    act(() => result.current.allProps.onCheckedChange(false, { shiftKey: false }));
    expect(result.current.value).toEqual([]);
  });

  it("tells the owner when the selection changes", () => {
    const onValueChange = vi.fn();
    const { result } = renderHook(() => useSelection({ ids: ["a", "b"], onValueChange }));
    act(() => result.current.toggle("a"));
    expect(onValueChange).toHaveBeenCalledWith(["a"]);
    act(() => result.current.clear());
    expect(onValueChange).toHaveBeenLastCalledWith([]);
  });

  it("controlled and uncontrolled agree", () => {
    const free = renderHook(() => useSelection({ ids: ["a", "b", "c"] }));
    const held = renderHook(() => useControlled(["a", "b", "c"]));
    for (const id of ["a", "c"]) {
      act(() => free.result.current.toggle(id));
      act(() => held.result.current.toggle(id));
    }
    expect(held.result.current.value).toEqual(free.result.current.value);
    expect(held.result.current.all).toBe(free.result.current.all);
    expect(held.result.current.count).toBe(free.result.current.count);
    act(() => free.result.current.selectAll());
    act(() => held.result.current.selectAll());
    expect(held.result.current.value).toEqual(free.result.current.value);
  });

  it("says what happens when the ids or the max change in the middle", () => {
    const { result, rerender } = renderHook(
      ({ ids, max }: { ids: string[]; max?: number }) => useSelection({ ids, max }),
      { initialProps: { ids: ["a", "b", "c"], max: 2 } },
    );
    act(() => result.current.toggle("a"));
    // A new order and a wider max: the range goes by the order now on screen.
    rerender({ ids: ["c", "b", "a"], max: 3 });
    act(() => result.current.toggle("c", { range: true }));
    expect(result.current.value).toEqual(["a", "c", "b"]);
  });

  it("looks up quickly with ten thousand ids", () => {
    const ids = Array.from({ length: 10_000 }, (_, i) => `row-${i}`);
    const { result } = renderHook(() => useSelection({ ids }));
    act(() => result.current.toggle("row-5000"));
    const started = performance.now();
    for (const id of ids) expect(result.current.has(id)).toBe(id === "row-5000");
    expect(performance.now() - started).toBeLessThan(500);
  });
});

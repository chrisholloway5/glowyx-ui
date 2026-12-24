import { act, renderHook } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { type UseStepsOptions, useSteps } from "./use-steps.js";

const steps = ["cart", "address", "payment", "review"];

const start = (options: Partial<UseStepsOptions> = {}) =>
  renderHook((props: Partial<UseStepsOptions>) => useSteps<string>({ steps, ...props }), {
    initialProps: options,
  });

function Place() {
  const { index, count } = useSteps({ steps, defaultValue: "payment" });
  return <p>{`${index + 1} of ${count}`}</p>;
}

describe("useSteps", () => {
  it("begins at the first step and goes on and back", () => {
    const onValueChange = vi.fn();
    const { result } = start({ onValueChange });
    expect(result.current).toMatchObject({ value: "cart", index: 0, count: 4, isFirst: true });
    act(() => result.current.next());
    act(() => result.current.next());
    expect(result.current).toMatchObject({ value: "payment", isFirst: false, isLast: false });
    expect(steps.map(result.current.status)).toEqual(["done", "done", "current", "upcoming"]);
    act(() => result.current.previous());
    expect(result.current.value).toBe("address");
    expect(onValueChange.mock.calls).toEqual([["address"], ["payment"], ["address"]]);
  });

  it("does nothing beyond the ends, nor when it is told to go where it is", () => {
    const onValueChange = vi.fn();
    const { result, rerender } = start({ value: "cart", onValueChange });
    act(() => result.current.previous());
    act(() => result.current.goTo("cart"));
    act(() => result.current.goTo("shipping"));
    rerender({ value: "review", onValueChange });
    act(() => result.current.next());
    expect(result.current.isLast).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("stays where its value says, and asks to go", () => {
    const onValueChange = vi.fn();
    const { result } = start({ value: "address", onValueChange });
    act(() => result.current.next());
    expect(onValueChange).toHaveBeenCalledWith("payment");
    expect(result.current.value).toBe("address");
  });

  it("refuses a step beyond the first open one when linear", () => {
    const { result } = start({ linear: true, defaultValue: "address", completed: ["cart"] });
    expect(steps.map(result.current.canGoTo)).toEqual([true, true, false, false]);
    act(() => result.current.goTo("payment"));
    expect(result.current.value).toBe("address");
    act(() => result.current.goTo("cart"));
    // Back at a step that is done, the way to the first open one stays free.
    expect(steps.map(result.current.canGoTo)).toEqual([true, true, false, false]);
    expect(start().result.current.canGoTo("review")).toBe(true);
  });

  it("goes one step on when linear, since that is what finishes a step", () => {
    const { result } = start({ linear: true });
    act(() => result.current.next());
    expect(result.current.value).toBe("address");
  });

  it("takes what is done from completed, whatever the order", () => {
    const { result } = start({ value: "payment", completed: ["review", "payment", "cart"] });
    expect(steps.map(result.current.status)).toEqual(["done", "upcoming", "current", "done"]);
    expect(result.current.status("shipping")).toBe("upcoming");
  });

  it("falls back to the nearest step before one that is gone, and says so once", () => {
    const onValueChange = vi.fn();
    const { result, rerender } = start({ defaultValue: "review", onValueChange });
    rerender({ steps: ["cart", "address"], onValueChange });
    expect(result.current).toMatchObject({ value: "address", index: 1 });
    rerender({ steps: ["cart", "address"], onValueChange });
    expect(onValueChange.mock.calls).toEqual([["address"]]);
    // It is there now: the old step coming back changes nothing.
    rerender({ steps, onValueChange });
    expect(result.current.value).toBe("address");
  });

  it("falls back to the first step when nothing before is left", () => {
    const { result, rerender } = start({ defaultValue: "address" });
    rerender({ steps: ["payment", "review"] });
    expect(result.current.value).toBe("payment");
  });

  it("says it once for a value from outside that nobody corrects", () => {
    const onValueChange = vi.fn();
    const { result, rerender } = renderHook(
      () => useSteps<string>({ steps: [...steps], value: "nowhere", onValueChange }),
      { wrapper: StrictMode },
    );
    rerender();
    expect(result.current.value).toBe("cart");
    expect(onValueChange.mock.calls).toEqual([["cart"]]);
  });

  it("keeps the current step by its name when one is added before it", () => {
    const { result, rerender } = start({ defaultValue: "payment" });
    rerender({ steps: ["cart", "gift", "address", "payment", "review"] });
    expect(result.current).toMatchObject({ value: "payment", index: 3 });
  });

  it("has nowhere to be in an empty list, and finds its place once the list is there", () => {
    const onValueChange = vi.fn();
    const { result, rerender } = start({ steps: [], defaultValue: "payment", onValueChange });
    expect(result.current).toMatchObject({
      value: undefined,
      index: -1,
      count: 0,
      isFirst: false,
      isLast: false,
    });
    act(() => result.current.next());
    act(() => result.current.previous());
    act(() => result.current.goTo("cart"));
    rerender({ steps, onValueChange });
    expect(result.current.value).toBe("payment");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("goes on from where people are by the time it is called", () => {
    const { result } = start({ defaultValue: "review" });
    const { next } = result.current;
    act(() => result.current.goTo("cart"));
    act(() => next());
    expect(result.current.value).toBe("address");
    expect(result.current.next).toBe(next);
  });

  it("works with a state of the caller's, and with a new list each time", () => {
    const { result } = renderHook(() => {
      const [step, setStep] = useState("cart");
      return useSteps({ steps: ["cart", "review"], value: step, onValueChange: setStep });
    });
    act(() => result.current.next());
    expect(result.current).toMatchObject({ value: "review", isLast: true });
  });

  it("knows the order on a server", () => {
    expect(renderToString(<Place />)).toContain("3 of 4");
  });
});

import { render, renderHook } from "@testing-library/react";
import * as React from "react";
import { type ComponentType, type ReactNode, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { useChangeEffect } from "./use-change-effect.js";

/** Only in React 19. */
const Activity = (
  React as { Activity?: ComponentType<{ mode: "visible" | "hidden"; children: ReactNode }> }
).Activity;

const seen: unknown[][] = [];
const log: string[] = [];

function Panel({ value }: { value: string }) {
  useChangeEffect(
    ([before]) => {
      log.push(`${before} to ${value}`);
      return () => {
        log.push("undone");
      };
    },
    [value],
  );
  return null;
}

interface Change {
  effect: (previous: readonly number[]) => (() => void) | undefined;
  deps: readonly number[];
}

function Watched() {
  useChangeEffect(
    (previous) => {
      seen.push([...previous]);
    },
    ["en"],
  );
  return <p>en</p>;
}

describe("useChangeEffect", () => {
  it.each([false, true])("does not run at the first render, StrictMode %s", (strict) => {
    const effect = vi.fn();
    const { rerender } = renderHook((deps: readonly number[]) => useChangeEffect(effect, deps), {
      initialProps: [1],
      ...(strict && { wrapper: StrictMode }),
    });
    expect(effect).not.toHaveBeenCalled();
    // Rendered again for another reason, with a new array of the same values.
    rerender([1]);
    rerender([1]);
    expect(effect).not.toHaveBeenCalled();
  });

  it("runs at a change and gives the values from before", () => {
    const effect = vi.fn();
    const { rerender } = renderHook(
      (deps: readonly [string, number]) => useChangeEffect(effect, deps),
      { initialProps: ["en", 1] },
    );
    rerender(["da", 2]);
    expect(effect).toHaveBeenCalledTimes(1);
    expect(effect).toHaveBeenCalledWith(["en", 1]);
    // Nothing changed since.
    rerender(["da", 2]);
    expect(effect).toHaveBeenCalledTimes(1);
  });

  it("takes another number of deps as a change", () => {
    const effect = vi.fn();
    const { rerender } = renderHook((deps: readonly unknown[]) => useChangeEffect(effect, deps), {
      initialProps: [1],
    });
    rerender([1, 2]);
    expect(effect).toHaveBeenCalledTimes(1);
    expect(effect).toHaveBeenCalledWith([1]);
  });

  it("takes NaN for equal to itself, and a change to it as a change", () => {
    const effect = vi.fn();
    const { rerender } = renderHook((deps: readonly number[]) => useChangeEffect(effect, deps), {
      initialProps: [1],
    });
    rerender([Number.NaN]);
    expect(effect).toHaveBeenCalledTimes(1);
    rerender([Number.NaN]);
    expect(effect).toHaveBeenCalledTimes(1);
  });

  it("calls the clean-up before the next run and when the component goes", () => {
    const cleanup = vi.fn();
    const { rerender, unmount } = renderHook(
      (deps: readonly number[]) =>
        useChangeEffect(() => {
          return cleanup;
        }, deps),
      { initialProps: [1] },
    );
    // It never ran, so there is nothing to clean up.
    expect(cleanup).not.toHaveBeenCalled();
    rerender([2]);
    // Another array with the same values is no change, and the timer or whatever it is goes on.
    rerender([2]);
    expect(cleanup).not.toHaveBeenCalled();
    rerender([3]);
    expect(cleanup).toHaveBeenCalledTimes(1);
    unmount();
    expect(cleanup).toHaveBeenCalledTimes(2);
  });

  it.skipIf(!Activity)("does once more what it undid while React had hidden it", () => {
    const page = (mode: "visible" | "hidden", value: string) =>
      Activity && (
        <Activity mode={mode}>
          <Panel value={value} />
        </Activity>
      );
    const { rerender, unmount } = render(page("visible", "a"));
    rerender(page("hidden", "a"));
    rerender(page("visible", "a"));
    expect(log).toEqual([]);
    rerender(page("visible", "b"));
    rerender(page("hidden", "b"));
    rerender(page("visible", "b"));
    expect(log).toEqual(["a to b", "undone", "a to b"]);
    unmount();
    expect(log).toHaveLength(4);
  });

  it("takes the newest function", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook(({ effect, deps }: Change) => useChangeEffect(effect, deps), {
      initialProps: { effect: first, deps: [1] },
    });
    rerender({ effect: second, deps: [1] });
    expect(second).not.toHaveBeenCalled();
    rerender({ effect: first, deps: [2] });
    expect(first).toHaveBeenCalledWith([1]);
    rerender({ effect: second, deps: [3] });
    expect(second).toHaveBeenCalledWith([2]);
    expect(first).toHaveBeenCalledTimes(1);
  });

  it("does nothing on a server", () => {
    expect(renderToString(<Watched />)).toBe("<p>en</p>");
    expect(seen).toEqual([]);
  });
});

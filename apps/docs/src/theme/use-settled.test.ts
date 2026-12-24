// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useSettled } from "./use-settled.ts";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it("waits for the end of a drag, and then has its last value", () => {
  const seen: string[] = [];
  const { result, rerender } = renderHook(
    ({ value }) => {
      const settled = useSettled(value);
      seen.push(settled);
      return settled;
    },
    { initialProps: { value: "a" } },
  );
  for (const value of ["b", "c", "d"]) {
    rerender({ value });
    act(() => void vi.advanceTimersByTime(100));
  }
  expect(result.current).toBe("a");
  act(() => void vi.advanceTimersByTime(100));
  expect(result.current).toBe("d");
  expect(seen).not.toContain("b");
});

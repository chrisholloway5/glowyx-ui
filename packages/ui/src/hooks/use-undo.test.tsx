import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { type UseUndoOptions, useUndo } from "./use-undo.js";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

function start<T>(initial: T | (() => T), options?: UseUndoOptions) {
  const { result } = renderHook(() => useUndo(initial, options), { wrapper: StrictMode });
  return {
    now: () => result.current,
    run: (work: (history: typeof result.current) => void) => act(() => work(result.current)),
  };
}

describe("useUndo", () => {
  it("walks the same way back and forth, and stops at both ends", () => {
    const { now, run } = start("a");
    expect(now()).toMatchObject({ value: "a", canUndo: false, canRedo: false });
    run(({ set }) => set("b"));
    run(({ set }) => set((last) => `${last}c`));
    expect(now()).toMatchObject({ value: "bc", undoSteps: 2, redoSteps: 0 });
    run(({ undo }) => undo());
    expect(now()).toMatchObject({ value: "b", canUndo: true, canRedo: true });
    run(({ undo }) => {
      undo();
      undo();
    });
    expect(now()).toMatchObject({ value: "a", canUndo: false, redoSteps: 2 });
    run(({ redo }) => redo());
    expect(now().value).toBe("b");
    run(({ redo }) => {
      redo();
      redo();
    });
    expect(now()).toMatchObject({ value: "bc", undoSteps: 2, canRedo: false });
  });

  it("drops what could be redone at a new change, but not at an equal one", () => {
    const { now, run } = start(1);
    run(({ set }) => set(2));
    run(({ undo }) => undo());
    run(({ set }) => set(1));
    expect(now()).toMatchObject({ value: 1, canUndo: false, canRedo: true });
    run(({ set }) => set(3));
    expect(now()).toMatchObject({ value: 3, undoSteps: 1, canRedo: false });
  });

  it("makes one step of a group whose changes follow each other in time", () => {
    const { now, run } = start("");
    for (const text of ["h", "he", "hey"]) {
      run(({ set }) => set(text, { group: "title" }));
      vi.advanceTimersByTime(400);
    }
    expect(now().undoSteps).toBe(1);
    vi.advanceTimersByTime(200);
    run(({ set }) => set("hey you", { group: "title" }));
    expect(now().undoSteps).toBe(2);
    run(({ set }) => set("Hey you", { group: "case" }));
    expect(now().undoSteps).toBe(3);
    run(({ undo }) => undo());
    // After a step back, typing is a step of its own.
    run(({ set }) => set("hey you!", { group: "title" }));
    run(({ undo }) => undo());
    expect(now().value).toBe("hey you");
  });

  it("leaves no step behind when a group ends where it began", () => {
    const { now, run } = start("a");
    run(({ set }) => set("ab", { group: "title" }));
    run(({ set }) => set("a", { group: "title" }));
    expect(now()).toMatchObject({ value: "a", canUndo: false });
    // What follows is a step again.
    run(({ set }) => set("ac", { group: "title" }));
    expect(now().undoSteps).toBe(1);
    run(({ undo }) => undo());
    expect(now()).toMatchObject({ value: "a", canUndo: false });
  });

  it("counts several changes in one handler as one only with a group", () => {
    const { now, run } = start(0);
    run(({ set }) => {
      set((n) => n + 1, { group: "add" });
      set((n) => n + 1, { group: "add" });
    });
    expect(now()).toMatchObject({ value: 2, undoSteps: 1 });
    run(({ set }) => {
      set((n) => n + 1);
      set((n) => n + 1);
    });
    expect(now()).toMatchObject({ value: 4, undoSteps: 3 });
  });

  it("shows a preview without a step, and steps back to where it began", () => {
    const { now, run } = start(0);
    run(({ set }) => set(1));
    run(({ undo }) => undo());
    run(({ set }) => set(5, { skip: true }));
    run(({ set }) => set(8, { skip: true }));
    expect(now()).toMatchObject({ value: 8, undoSteps: 0, canUndo: true, canRedo: true });
    // Called off.
    run(({ set }) => set(0, { skip: true }));
    expect(now()).toMatchObject({ value: 0, canUndo: false, canRedo: true });
    run(({ set }) => set(8, { skip: true }));
    run(({ set }) => set(8));
    expect(now()).toMatchObject({ value: 8, undoSteps: 1, canRedo: false });
    run(({ set }) => set(9, { skip: true }));
    run(({ undo }) => undo());
    expect(now()).toMatchObject({ value: 8, undoSteps: 1 });
    run(({ undo }) => undo());
    expect(now().value).toBe(0);
  });

  it("lets the oldest steps go beyond the limit", () => {
    const { now, run } = start(0, { limit: 2 });
    for (const n of [1, 2, 3, 4]) run(({ set }) => set(n));
    expect(now().undoSteps).toBe(2);
    for (let i = 0; i < 5; i++) run(({ undo }) => undo());
    expect(now().value).toBe(2);
  });

  it("begins anew with reset", () => {
    const { now, run } = start(() => "old");
    expect(now().value).toBe("old");
    run(({ set }) => set("older"));
    run(({ reset }) => reset("new"));
    expect(now()).toMatchObject({ value: "new", canUndo: false, canRedo: false });
  });

  it("keeps its functions, and shows when a kept state is changed in place", () => {
    const { now, run } = start({ names: ["Ada"] });
    const first = now();
    run(({ set }) => set({ names: [] }));
    for (const name of ["set", "undo", "redo", "reset"] as const) {
      expect(now()[name]).toBe(first[name]);
    }
    expect(() => {
      now().value.names = ["Bo"];
    }).toThrow(TypeError);
    // Others change inside by nature.
    const { now: map } = start(new Map([["a", 1]]));
    expect(Object.isFrozen(map().value)).toBe(false);
    expectTypeOf(map().value).toEqualTypeOf<Map<string, number>>();
  });
});

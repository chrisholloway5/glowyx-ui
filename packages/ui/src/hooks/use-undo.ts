"use client";

import { useCallback, useReducer } from "react";

export interface UseUndoOptions {
  /** The most steps that are kept. The oldest go first. Default `100`. */
  limit?: number | undefined;
  /**
   * How long after a change another one of the same `group` still belongs to its step, in
   * milliseconds. Default `500`.
   */
  groupWithin?: number | undefined;
}

export interface UndoSetOptions {
  /**
   * Changes with the same name that follow each other within `groupWithin` are one step: the letters
   * typed in one field, for instance.
   */
  group?: string | undefined;
  /**
   * Shows the value without making a step, as a preview while something is dragged. The next change
   * without it is one step, back to where the preview began. Default `false`.
   */
  skip?: boolean | undefined;
}

export interface UseUndoReturn<T> {
  value: T;
  /** Changes the value, as the function from `useState` does. */
  set: (next: T | ((now: T) => T), options?: UndoSetOptions) => void;
  /** One step back. Without one it does nothing. During a preview it takes the preview back. */
  undo: () => void;
  /** One step forward again. Without one it does nothing. */
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  /** How many steps lead back, a preview apart. */
  undoSteps: number;
  /** How many steps lead forward. */
  redoSteps: number;
  /** Begins anew with this value and forgets all steps, after loading another document. */
  reset: (value: T) => void;
}

interface History<T> {
  past: readonly T[];
  /** The value after the last step. A preview is `now` and not yet this. */
  kept: T;
  now: T;
  /** The next one first. */
  future: readonly T[];
  group: string | undefined;
  at: number;
}

type Action<T> =
  | ({ do: "set"; next: T | ((now: T) => T); at: number } & UndoSetOptions)
  | { do: "undo" }
  | { do: "redo" }
  | { do: "reset"; value: T };

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

/**
 * A state that is changed in place changes in the past too. Frozen, the attempt throws where it is
 * made. Only plain objects and lists: others may need to change inside.
 */
function guard<T>(value: T): T {
  try {
    if (process.env.NODE_ENV === "production") return value;
  } catch {
    return value;
  }
  if (typeof value !== "object" || value === null) return value;
  const kind = Object.getPrototypeOf(value);
  return Array.isArray(value) || kind === Object.prototype || kind === null
    ? Object.freeze(value)
    : value;
}

function begin<T>(value: T): History<T> {
  guard(value);
  return { past: [], kept: value, now: value, future: [], group: undefined, at: 0 };
}

/**
 * State with undo and redo. Give changes that a person would call one step the same `group`. The
 * values are kept as they are, so change an object by making a new one.
 *
 * All functions stay the same in every render and work on the newest state. No keys are bound: use
 * `useHotkey` for them.
 */
export function useUndo<T>(
  initial: T | (() => T),
  { limit = 100, groupWithin = 500 }: UseUndoOptions = {},
): UseUndoReturn<T> {
  // React runs it while rendering, perhaps twice: the time comes with the action for that reason.
  const step = (state: History<T>, action: Action<T>): History<T> => {
    const { past, kept, now, future } = state;
    if (action.do === "reset") return begin(action.value);

    if (action.do === "undo") {
      if (!Object.is(now, kept)) return { ...state, now: kept, group: undefined };
      const last = past.length - 1;
      if (last < 0) return state;
      const value = past[last] as T;
      return {
        past: past.slice(0, last),
        kept: value,
        now: value,
        future: [kept, ...future],
        group: undefined,
        at: 0,
      };
    }

    if (action.do === "redo") {
      if (future.length === 0) return state;
      const value = future[0] as T;
      return {
        past: [...past, kept],
        kept: value,
        now: value,
        future: future.slice(1),
        group: undefined,
        at: 0,
      };
    }

    const { next, group, skip, at } = action;
    const value = guard(typeof next === "function" ? (next as (now: T) => T)(now) : next);
    // Back where the last step ended, or a preview: what could be redone still can be.
    if (skip || Object.is(value, kept)) {
      return Object.is(value, now) ? state : { ...state, now: value };
    }
    const together = group !== undefined && group === state.group && at - state.at <= groupWithin;
    // Typed and deleted again: a step back would show nothing.
    if (together && past.length > 0 && Object.is(value, past[past.length - 1])) {
      return { ...begin(value), past: past.slice(0, -1) };
    }
    const steps = together ? past : [...past, kept];
    return {
      past: steps.slice(Math.max(0, steps.length - limit)),
      kept: value,
      now: value,
      future: [],
      group,
      at,
    };
  };

  const [state, dispatch] = useReducer(step, undefined, () =>
    begin(typeof initial === "function" ? (initial as () => T)() : initial),
  );

  const set = useCallback((next: T | ((now: T) => T), options?: UndoSetOptions) => {
    dispatch({ ...options, do: "set", next, at: Date.now() });
  }, []);
  const undo = useCallback(() => dispatch({ do: "undo" }), []);
  const redo = useCallback(() => dispatch({ do: "redo" }), []);
  const reset = useCallback((value: T) => dispatch({ do: "reset", value }), []);

  const { past, kept, now, future } = state;
  return {
    value: now,
    set,
    undo,
    redo,
    canUndo: past.length > 0 || !Object.is(now, kept),
    canRedo: future.length > 0,
    undoSteps: past.length,
    redoSteps: future.length,
    reset,
  };
}

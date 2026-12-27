"use client";

import { useEffect, useInsertionEffect, useState } from "react";

/** How a run ended. `run` always resolves with one of these and never rejects. */
export type AsyncActionResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      /** What the action threw. For the other reasons, an error that names them. */
      error: unknown;
      /**
       * `failed`: the action threw. `cancelled`: `cancel`, a newer run or unmounting ended it.
       * `ignored`: it never began, as another was on its way.
       */
      reason: "failed" | "cancelled" | "ignored";
    };

export interface UseAsyncActionOptions<T, Args extends unknown[] = []> {
  /**
   * What a second run does while the first is on its way. `ignore`: nothing, as for a payment.
   * `replace`: cancels the first, as for a search. `queue`: waits its turn. Default `"ignore"`.
   */
  overlap?: "ignore" | "replace" | "queue" | undefined;
  /** Called with what the action gave and what it was run with, even when the component has gone. */
  onSuccess?: ((data: T, ...args: Args) => void) | undefined;
  /** Called with what the action threw, but not for a run that was cancelled or ignored. */
  onError?: ((error: unknown, ...args: Args) => void) | undefined;
  /**
   * The message of `error` when the action failed and threw nothing, as `Promise.reject()` does.
   * Default "The action failed."
   */
  failedMessage?: string | undefined;
}

export interface UseAsyncActionReturn<T, Args extends unknown[] = []> {
  /** Runs the action. The promise never rejects, so nobody has to catch it. */
  run: (...args: Args) => Promise<AsyncActionResult<T>>;
  /** `true` while a run is on its way or waits its turn. */
  pending: boolean;
  /** What the last run threw, or `null`. The next run clears it. */
  error: unknown;
  /** What the last successful run gave. It stays until another one succeeds. */
  data: T | undefined;
  /** Forgets `data` and `error`. It doesn't stop a run: that is `cancel`. */
  reset: () => void;
  /** Cancels what runs and what waits. */
  cancel: () => void;
}

type Action<T, Args extends unknown[]> = (
  context: { signal: AbortSignal },
  ...args: Args
) => Promise<T> | T;

type State<T> = Pick<UseAsyncActionReturn<T>, "pending" | "error" | "data">;

interface Run<T> {
  begin: () => void;
  end: (result: AsyncActionResult<T>) => void;
  controller: AbortController;
}

/** An error in a callback of the page's own is neither the action's nor may it hold up the queue. */
function report(error: unknown): void {
  if (typeof reportError === "function") reportError(error);
  else console.error(error);
}

/** Keeps the runs apart. Whether one is on its way is known here at once, and not after a render. */
function createRunner<T, Args extends unknown[]>(
  setState: (change: (last: State<T>) => State<T>) => void,
) {
  let action: Action<T, Args>;
  let options: UseAsyncActionOptions<T, Args>;
  let current: Run<T> | undefined;
  let waiting: Run<T>[] = [];

  const update = (change: Partial<State<T>>) => setState((last) => ({ ...last, ...change }));

  function abort(run: Run<T>) {
    run.controller.abort();
    run.end({ ok: false, error: run.controller.signal.reason, reason: "cancelled" });
  }

  function cancel() {
    const runs = current ? [current, ...waiting] : [];
    current = undefined;
    waiting = [];
    for (const run of runs) abort(run);
    if (runs.length > 0 && !current) update({ pending: false });
  }

  function run(...args: Args): Promise<AsyncActionResult<T>> {
    const { overlap = "ignore" } = options;
    if (current && overlap === "ignore") {
      const error = new Error("Ignored: another run is still on its way.");
      return Promise.resolve({ ok: false, error, reason: "ignored" });
    }
    // The one of this render, also for a run that waits: a later one may be about something else.
    const act = action;
    return new Promise((resolve) => {
      const controller = new AbortController();
      const settle = (result: AsyncActionResult<T>) => {
        // The late answer of a run that was cancelled.
        if (current !== own) return;
        const change = result.ok
          ? { data: result.data }
          : // null would say that there is no error.
            { error: result.error ?? new Error(options.failedMessage ?? "The action failed.") };
        // Its place is free by now, so that a callback can run the action again.
        const next = waiting.shift();
        current = next;
        update({ ...change, pending: next !== undefined });
        try {
          if (result.ok) options.onSuccess?.(result.data, ...args);
          else options.onError?.(result.error, ...args);
        } catch (error) {
          report(error);
        }
        resolve(result);
        // A callback may have cancelled it.
        if (next && current === next) next.begin();
      };
      const own: Run<T> = {
        controller,
        end: resolve,
        begin() {
          update({ pending: true, error: null });
          const fail = (error: unknown) => settle({ ok: false, error, reason: "failed" });
          // In the event itself, since a browser lets some things happen only there.
          try {
            Promise.resolve(act({ signal: controller.signal }, ...args)).then(
              (data) => settle({ ok: true, data }),
              fail,
            );
          } catch (error) {
            // Later, as for a promise: whoever called has nothing in hand yet.
            Promise.resolve().then(() => fail(error));
          }
        },
      };
      if (current && overlap === "queue") {
        waiting.push(own);
        return;
      }
      const older = current ? [current, ...waiting] : [];
      waiting = [];
      current = own;
      for (const old of older) abort(old);
      // What listens to the older signal may have cancelled this one too.
      if (current === own) own.begin();
    });
  }

  return {
    run,
    cancel,
    reset: () => update({ data: undefined, error: null }),
    use(nextAction: Action<T, Args>, nextOptions: UseAsyncActionOptions<T, Args>) {
      action = nextAction;
      options = nextOptions;
    },
    /** An order was meant, though the page is left. An answer to a search is of no use any more. */
    leave() {
      if (options.overlap === "replace") cancel();
    },
  };
}

/**
 * Runs something that takes time when it is told to, with its state, its error and no double
 * sending. `run`, `reset` and `cancel` keep their identity; call them in events and effects. It has
 * no cache and doesn't run by itself: load what a page shows with your framework.
 */
export function useAsyncAction<T, Args extends unknown[] = []>(
  action: (context: { signal: AbortSignal }, ...args: Args) => Promise<T> | T,
  options: UseAsyncActionOptions<T, Args> = {},
): UseAsyncActionReturn<T, Args> {
  const [state, setState] = useState<State<T>>({ pending: false, error: null, data: undefined });
  const [runner] = useState(() => createRunner<T, Args>(setState));
  useInsertionEffect(() => runner.use(action, options));
  useEffect(() => runner.leave, [runner]);
  const { run, reset, cancel } = runner;
  return { run, ...state, reset, cancel };
}

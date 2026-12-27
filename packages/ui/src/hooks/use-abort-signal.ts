"use client";

import { useInsertionEffect, useState } from "react";

export interface NextSignalOptions {
  /** Ends the signal after so many milliseconds, with a `"TimeoutError"`. Default: never. */
  timeout?: number | undefined;
  /** A signal of the app's. When it ends, the new one does too, with the same reason. */
  signal?: AbortSignal | undefined;
}

export interface UseAbortSignalReturn {
  /** Gives a new signal for a request, and ends the one before. */
  next: (options?: NextSignalOptions) => AbortSignal;
  /** Ends the present signal. The reason is an `"AbortError"` unless you give another. */
  abort: (reason?: unknown) => void;
}

const stopped = (text: string) => new DOMException(text, "AbortError");

function createSignals() {
  let end: ((reason: unknown) => void) | undefined;
  let isGone = false;

  return {
    next({ timeout, signal }: NextSignalOptions = {}) {
      end?.(stopped("A newer request has taken its place."));
      const controller = new AbortController();
      // Whoever still asks after the component has gone gets a signal that has ended.
      if (isGone) controller.abort(stopped("The component has gone."));
      else if (signal?.aborted) controller.abort(signal.reason);
      if (controller.signal.aborted) return controller.signal;

      const finish = (reason: unknown) => {
        clearTimeout(timer);
        signal?.removeEventListener("abort", onAbort);
        end = undefined;
        controller.abort(reason);
      };
      const onAbort = () => finish(signal?.reason);
      // A browser can't wait longer than 24 days, and would end the signal at once.
      const timer =
        timeout !== undefined && timeout < 2 ** 31
          ? setTimeout(() => finish(new DOMException("It took too long.", "TimeoutError")), timeout)
          : undefined;
      signal?.addEventListener("abort", onAbort);
      end = finish;
      return controller.signal;
    },
    abort(reason: unknown = stopped("It was stopped.")) {
      end?.(reason);
    },
    mount() {
      isGone = false;
      return () => {
        isGone = true;
        end?.(stopped("The component has gone."));
      };
    },
  };
}

/**
 * Hands out signals for requests that begin in an event: each new one ends the one before, so that a
 * late answer never overwrites a newer one, and the last ends when the component goes.
 *
 * Call `next` in an event or an effect, never while rendering.
 */
export function useAbortSignal(): UseAbortSignalReturn {
  const [{ next, abort, mount }] = useState(createSignals);

  // Before all other effects, which may ask for a signal at once. And a part of the page that React only
  // hides (Activity) keeps its request: its other effects end there, and its state goes on.
  useInsertionEffect(mount, [mount]);

  return { next, abort };
}

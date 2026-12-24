"use client";

import { useEffect, useInsertionEffect, useState } from "react";

/** What the server says about a change: nothing, or the value it has taken instead. */
// biome-ignore lint/suspicious/noConfusingVoidType: what setState returns has to fit, and that is void.
export type CommitAnswer<T> = { value: T } | undefined | void;

export interface UseOptimisticValueOptions<T> {
  /** What the server last said. When it changes, it is shown. */
  value: T;
  /**
   * Sends a choice. The hook waits for a promise, and goes back when it is rejected. Resolve with
   * `{ value }` when the server may take another value than it was sent, such as 3 instead of 5.
   */
  onCommit: (next: T) => CommitAnswer<T> | Promise<CommitAnswer<T>>;
  /** Waits so many milliseconds for further changes, and sends only the last. Default `0`. */
  delay?: number | undefined;
  /** Whether two values are the same. Needed for objects and lists. Default `Object.is`. */
  isEqual?: ((a: T, b: T) => boolean) | undefined;
}

export interface UseOptimisticValueReturn<T> {
  /** What to show: the last choice, or what the server said. */
  value: T;
  /** Shows a value at once, and sends it. Takes a function of the last value, too. */
  set: (next: T | ((last: T) => T)) => void;
  /** Sends a change that still waits for its `delay`. */
  flush: () => void;
  /** `true` from a change until the server's answer. */
  pending: boolean;
  /** Why the last change wasn't saved, or `null`. The next change clears it. */
  error: unknown;
}

/** In a box, since the value itself may be null or undefined. */
type Box<T> = { value: T } | null;

interface Shown<T> {
  /** What is shown instead of the saved value. */
  choice: Box<T>;
  /** The saved value it stands in for: another one ends it. */
  saved: T;
  pending: boolean;
  error: unknown;
}

/** The longest a browser's timer waits. A longer one would run out at once. */
const LONGEST = 2 ** 31 - 1;

/** Sends one change at a time, and always the newest. It lives longer than its component. */
function createSender<T>(first: UseOptimisticValueOptions<T>, onChange: (next: Shown<T>) => void) {
  let options = first;
  let waiting: Box<T> = null;
  let sending: { value: T; saved: T } | null = null;
  /** What the server has taken, until the saved value says so itself. */
  let accepted: Box<T> = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const same = (a: T, b: T) => (options.isEqual ?? Object.is)(a, b);
  const show = (next: Omit<Shown<T>, "saved">) => onChange({ ...next, saved: options.value });
  const onServer = () => (accepted ? accepted.value : options.value);

  function settle(request: typeof sending, answer: CommitAnswer<T>, failure: Box<unknown>) {
    // A page that was left had to send a second one before the first was answered.
    if (!request || request !== sending) return;
    sending = null;
    if (!failure) {
      if (answer && typeof answer === "object" && "value" in answer) {
        accepted = { value: answer.value };
      } else {
        // A saved value that came in the meantime is the server's word on this change.
        accepted = same(options.value, request.saved) ? { value: request.value } : null;
      }
    }
    // Back at what was just answered, or already what the server has.
    if (
      waiting &&
      (same(waiting.value, request.value) || (!failure && same(waiting.value, onServer())))
    ) {
      clearTimeout(timer);
      timer = undefined;
      waiting = null;
    }
    if (!waiting) show({ choice: accepted, pending: false, error: failure ? failure.value : null });
    else if (timer === undefined) send();
  }

  function send(evenIfBusy = false) {
    clearTimeout(timer);
    timer = undefined;
    // The answer to the last one sends it.
    if (!waiting || (sending && !evenIfBusy)) return;
    const { value } = waiting;
    waiting = null;
    const request = { value, saved: options.value };
    sending = request;
    const fail = (reason: unknown) =>
      settle(request, undefined, { value: reason ?? new Error("The change wasn't saved.") });
    try {
      const answer = options.onCommit(value);
      if (answer && typeof answer === "object" && "then" in answer) {
        answer.then((late) => settle(request, late, null), fail);
      } else {
        settle(request, answer, null);
      }
    } catch (reason) {
      fail(reason);
    }
  }

  return {
    update(next: UseOptimisticValueOptions<T>) {
      const changed = !same(options.value, next.value);
      options = next;
      if (!changed) return;
      // The page only now shows the change before the one on its way. That is no word on this one.
      if (sending && accepted && same(accepted.value, next.value)) sending.saved = next.value;
      accepted = null;
    },
    set(next: T | ((last: T) => T)) {
      const last = waiting ?? sending;
      const value =
        typeof next === "function"
          ? (next as (last: T) => T)(last ? last.value : onServer())
          : next;
      clearTimeout(timer);
      timer = undefined;
      if (!sending && same(value, onServer())) {
        waiting = null;
        show({ choice: accepted, pending: false, error: null });
        return;
      }
      waiting = { value };
      show({ choice: waiting, pending: true, error: null });
      const { delay = 0 } = options;
      if (delay > 0) timer = setTimeout(send, Math.min(delay, LONGEST));
      else send();
    },
    flush: () => send(),
    /** No answer comes to a page that is gone, so it doesn't wait for one. */
    leave: () => send(true),
  };
}

/**
 * Shows a change at once and saves it behind the scenes: one request at a time, always the newest
 * choice, and back to what the server has when it fails. Works in React 18, too.
 */
export function useOptimisticValue<T>(
  options: UseOptimisticValueOptions<T>,
): UseOptimisticValueReturn<T> {
  const { value: saved, isEqual = Object.is } = options;
  const [shown, setShown] = useState<Shown<T>>({
    choice: null,
    saved,
    pending: false,
    error: null,
  });
  const [sender] = useState(() => createSender(options, setShown));

  let { choice } = shown;
  // In the same render: an effect would show the old choice once more.
  if (choice && !shown.pending && !isEqual(shown.saved, saved)) {
    choice = null;
    setShown({ ...shown, choice });
  }

  useInsertionEffect(() => sender.update(options));

  useEffect(() => {
    const onHidden = () => {
      if (document.visibilityState === "hidden") sender.flush();
    };
    window.addEventListener("pagehide", sender.leave);
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      window.removeEventListener("pagehide", sender.leave);
      document.removeEventListener("visibilitychange", onHidden);
      // Who presses plus and closes the drawer means it.
      sender.flush();
    };
  }, [sender]);

  return {
    value: choice ? choice.value : saved,
    set: sender.set,
    flush: sender.flush,
    pending: shown.pending,
    error: shown.error,
  };
}

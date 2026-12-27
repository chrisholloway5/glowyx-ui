"use client";

import { useEffect, useRef } from "react";
import { useStableCallback } from "./use-stable-callback.js";

export interface UncaughtError {
  /** What was thrown, or what the promise was rejected with. */
  error: unknown;
  /** Something to read, whatever was thrown. */
  message: string;
  /** `"promise"` for a promise that failed and that nobody asked, `"error"` for all others. */
  kind: "error" | "promise";
  /** The address of the script. Not for a promise: there look into the stack of `error`. */
  source?: string | undefined;
  line?: number | undefined;
  column?: number | undefined;
  /** How often it came since it was last reported, this time included. */
  count: number;
}

export interface UseUncaughtErrorsOptions {
  /** Leaves out what has one of these in its message or in the address of its script. */
  ignore?: readonly (string | RegExp)[] | undefined;
  /** The most reports in a minute, for all errors together. Default `10`. */
  limit?: number | undefined;
  /** Whether it listens. Default `true`. */
  enabled?: boolean | undefined;
}

const MINUTE = 60_000;
/** So many different errors are remembered, and then the oldest is forgotten. */
const MOST = 50;

/** Two messages of browsers that are no errors: a size is only measured one frame later. */
const harmless = /^ResizeObserver loop /;

const nameOf = (reason: unknown) => (reason as { name?: unknown } | null | undefined)?.name;

function messageOf(reason: unknown): string {
  if (typeof reason === "string" && reason) return reason;
  const { message } = (reason ?? {}) as { message?: unknown };
  if (typeof message === "string" && message) return message;
  const name = nameOf(reason);
  if (typeof name === "string" && name) return name;
  // An answer of fetch, or an event: as JSON they would be "{}".
  const kind = Object.prototype.toString.call(reason);
  if (typeof reason === "object" && !/ (Object|Array|Null)\]$/.test(kind)) return kind;
  try {
    const text = reason === undefined ? "" : JSON.stringify(reason);
    if (text) return text.slice(0, 200);
  } catch {
    // Something that holds itself.
  }
  return "Rejected without a reason";
}

/**
 * Hears of the errors that nobody has caught, in a click, a timer or a promise, to send them to your own
 * service. An error boundary doesn't hear of those.
 *
 * An error that comes again and again is reported once a minute, with its count. The browser goes on to
 * write every one to the console.
 */
export function useUncaughtErrors(
  onError: (error: UncaughtError) => unknown,
  { ignore = [], limit = 10, enabled = true }: UseUncaughtErrorsOptions = {},
): void {
  const memory = useRef({
    kinds: new Map<string, { reportedAt: number; count: number }>(),
    reports: [] as number[],
  });

  const hear = useStableCallback((found: Omit<UncaughtError, "count">) => {
    const { error, message, source = "", line, column } = found;
    // Not by test(), which begins in the middle for a pattern with the flag g.
    const has = (text: string, rule: string | RegExp) =>
      typeof rule === "string" ? text.includes(rule) : text.search(rule) >= 0;
    if (harmless.test(message)) return;
    if (ignore.some((rule) => has(message, rule) || has(source, rule))) return;

    const { kinds, reports } = memory.current;
    const stack = source ? "" : String((error as Error | undefined)?.stack ?? "");
    const kind = [message, source, line, column, ...stack.split("\n", 3)].join("\n");
    const seen = kinds.get(kind) ?? { reportedAt: Number.NEGATIVE_INFINITY, count: 0 };
    seen.count += 1;
    kinds.set(kind, seen);
    if (kinds.size > MOST) kinds.delete(kinds.keys().next().value as string);

    const now = Date.now();
    while (reports[0] !== undefined && now - reports[0] >= MINUTE) reports.shift();
    if (now - seen.reportedAt < MINUTE || reports.length >= limit) return;
    reports.push(now);
    const { count } = seen;
    seen.reportedAt = now;
    seen.count = 0;

    // Or an error in the report would be reported, and that one too.
    const fail = (cause: unknown) =>
      console.error("Glowyx UI: an error couldn't be reported.", cause);
    try {
      const answer = onError({ ...found, count }) as PromiseLike<unknown> | undefined;
      if (typeof answer?.then === "function") answer.then(undefined, fail);
    } catch (cause) {
      fail(cause);
    }
  });

  useEffect(() => {
    if (!enabled) return;
    const onErrorEvent = (event: ErrorEvent) => {
      if (event.defaultPrevented) return;
      const { error, filename, lineno, colno } = event;
      hear({
        error,
        message: (error instanceof Error && error.message) || event.message || messageOf(error),
        kind: "error",
        source: filename || undefined,
        line: lineno || undefined,
        column: colno || undefined,
      });
    };
    const onRejection = ({ defaultPrevented, reason }: PromiseRejectionEvent) => {
      // A request that was stopped on purpose is no error.
      if (defaultPrevented || nameOf(reason) === "AbortError") return;
      hear({ error: reason, message: messageOf(reason), kind: "promise" });
    };
    window.addEventListener("error", onErrorEvent);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onErrorEvent);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, [enabled, hear]);
}

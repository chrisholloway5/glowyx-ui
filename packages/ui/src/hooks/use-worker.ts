"use client";

import { useEffect, useInsertionEffect, useState } from "react";
import type { WorkerCall, WorkerFailure, WorkerReply } from "../lib/answer-calls.js";
import type { AsyncActionResult } from "./use-async-action.js";

export interface UseWorkerOptions {
  /**
   * What a second run does while the first is on its way. `"replace"` ends the first with its worker,
   * as a search wants; `"queue"` waits its turn on the same one. Default `"replace"`.
   */
  overlap?: "replace" | "queue" | undefined;
  /** How long the worker stays without work, in milliseconds, or `Infinity`. Default `30000`. */
  keepAlive?: number | undefined;
  /** Called with how far the run is, from 0 to 1, each time the worker says so. */
  onProgress?: ((value: number) => void) | undefined;
}

export interface UseWorkerReturn<Input, Output> {
  /**
   * Sends the input to the worker and gives its answer. The promise never rejects. What is in
   * `transfer` is handed over instead of copied, and is empty on the page from then on.
   */
  run: (input: Input, transfer?: Transferable[]) => Promise<AsyncActionResult<Output>>;
  /** Whether a run is on its way. */
  pending: boolean;
  /** How far the run is, from 0 to 1, as the worker says. */
  progress: number;
  /** What the last run failed with, or `null`. */
  error: unknown;
  /** Ends the worker and cancels what runs and what waits. */
  cancel: () => void;
}

interface State {
  pending: boolean;
  progress: number;
  error: unknown;
}

interface Job<Input, Output> {
  id: number;
  input: Input;
  transfer: Transferable[] | undefined;
  end: (result: AsyncActionResult<Output>) => void;
}

/** The longest a browser's timer waits. A longer one would run out at once. */
const LONGEST = 2 ** 31 - 1;

const isReply = <Output>(data: unknown): data is WorkerReply<Output> =>
  typeof data === "object" && data !== null && "glowyx" in data && data.glowyx !== "call";

/** An Error out of what came: a browser sends neither its name nor always its message. */
function errorOf(thrown: unknown): unknown {
  if (thrown instanceof Error) return thrown;
  const { name = "Error", message, stack } = (thrown ?? {}) as Partial<WorkerFailure>;
  const error = new Error(
    message || "Glowyx UI: the worker's file can't be loaded, or it broke off without a reason.",
  );
  return Object.assign(error, { name }, stack && { stack });
}

const cancelled = {
  ok: false,
  reason: "cancelled",
  error: new DOMException("The run was cancelled.", "AbortError"),
} as const;

/** The worker and its runs, which React only shows. */
function createRunner<Input, Output>(show: (change: Partial<State>) => void) {
  let create: () => Worker;
  let options: UseWorkerOptions;
  let worker: Worker | undefined;
  let current: Job<Input, Output> | undefined;
  let waiting: Job<Input, Output>[] = [];
  let isGone = false;
  let count = 0;
  let rest: ReturnType<typeof setTimeout> | undefined;

  const stop = () => {
    clearTimeout(rest);
    worker?.terminate();
    worker = undefined;
  };

  /** Ends the worker, and with it all that runs and waits. One in a loop can't be asked to stop. */
  const endAll = (result: AsyncActionResult<Output>) => {
    const jobs = current ? [current, ...waiting] : [];
    current = undefined;
    waiting = [];
    stop();
    for (const job of jobs) job.end(result);
    return jobs.length > 0;
  };

  const fail = (thrown: unknown) => {
    const error = errorOf(thrown);
    if (endAll({ ok: false, reason: "failed", error }))
      show({ pending: false, progress: 0, error });
  };

  const settle = (result: AsyncActionResult<Output>) => {
    current?.end(result);
    current = waiting.shift();
    if (current) return begin(current);
    show({ pending: false, progress: 0, error: result.ok ? null : result.error });
    const { keepAlive = 30_000 } = options;
    if (keepAlive < LONGEST) rest = setTimeout(stop, keepAlive);
  };

  const start = () => {
    const made = create();
    // What an ended worker had sent already isn't heard any more.
    const heard = (act: (event: MessageEvent) => void) => (event: MessageEvent) => {
      if (made === worker) act(event);
    };
    made.onmessage = heard(({ data }) => {
      if (!isReply<Output>(data) || data.id !== current?.id) return;
      if (data.glowyx === "answer") return settle({ ok: true, data: data.output });
      if (data.glowyx === "error") {
        return settle({ ok: false, reason: "failed", error: errorOf(data.error) });
      }
      show({ progress: data.value });
      options.onProgress?.(data.value);
    });
    made.onmessageerror = heard(() => {
      if (!current) return;
      const error = new Error("Glowyx UI: the worker's answer can't be read on the page.");
      settle({ ok: false, reason: "failed", error });
    });
    made.onerror = (event) => {
      if (made === worker) fail(event.error ?? { message: event.message });
    };
    return made;
  };

  const begin = (job: Job<Input, Output>) => {
    clearTimeout(rest);
    current = job;
    show({ pending: true, progress: 0, error: null });
    try {
      worker ??= start();
    } catch (thrown) {
      return fail(thrown);
    }
    const call: WorkerCall<Input> = { glowyx: "call", id: job.id, input: job.input };
    try {
      worker.postMessage(call, job.transfer ?? []);
    } catch (thrown) {
      // Something in this input can't be sent, such as a function. The others can.
      settle({ ok: false, reason: "failed", error: thrown });
    }
  };

  return {
    run(input: Input, transfer?: Transferable[]) {
      return new Promise<AsyncActionResult<Output>>((end) => {
        if (isGone) return end(cancelled);
        const job = { id: count++, input, transfer, end };
        if (current && options.overlap === "queue") return waiting.push(job);
        if (current) endAll(cancelled);
        begin(job);
      });
    },
    cancel() {
      if (endAll(cancelled)) show({ pending: false, progress: 0 });
    },
    use(nextCreate: () => Worker, nextOptions: UseWorkerOptions) {
      create = nextCreate;
      options = nextOptions;
    },
    arrive() {
      isGone = false;
      return () => {
        isGone = true;
        endAll(cancelled);
      };
    },
  };
}

/**
 * Does heavy work in a worker, a file of its own, so that typing and scrolling stay smooth. The
 * worker's file calls `answerCalls`.
 *
 * The worker starts with the first `run` and ends after `keepAlive` without work, or with the
 * component. For work under 50 ms it isn't worth it.
 */
export function useWorker<Input, Output>(
  create: () => Worker,
  options: UseWorkerOptions = {},
): UseWorkerReturn<Input, Output> {
  const [state, setState] = useState<State>({ pending: false, progress: 0, error: null });
  const [runner] = useState(() =>
    createRunner<Input, Output>((change) => setState((last) => ({ ...last, ...change }))),
  );
  useInsertionEffect(() => runner.use(create, options));
  // Before the effects of the children, which may run something as soon as they are there.
  useInsertionEffect(() => runner.arrive(), [runner]);
  // Also when the component is only hidden.
  useEffect(() => runner.cancel, [runner]);
  return { ...state, run: runner.run, cancel: runner.cancel };
}

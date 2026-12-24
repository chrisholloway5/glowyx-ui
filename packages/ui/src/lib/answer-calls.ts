// The worker's side of useWorker. Nothing is imported here, so that a small worker stays small.

/** What the page sends. `glowyx` tells these messages from any others the worker may get. */
export interface WorkerCall<Input = unknown> {
  glowyx: "call";
  /** Its number. Every answer carries it, so that it finds its call. */
  id: number;
  input: Input;
}

/** What the worker sends back: any number of `progress`, then one `answer` or one `error`. */
export type WorkerReply<Output = unknown> =
  | { glowyx: "progress"; id: number; value: number }
  | { glowyx: "answer"; id: number; output: Output }
  | { glowyx: "error"; id: number; error: WorkerFailure };

/** An error in plain words. As an Error, browsers would drop its own name and often its stack. */
export interface WorkerFailure {
  name: string;
  message: string;
  stack?: string | undefined;
}

/** What is used of a worker's global scope: the DOM's types only know the page's. */
interface WorkerScope {
  DedicatedWorkerGlobalScope?: unknown | undefined;
  addEventListener(type: "message", listener: (event: MessageEvent<unknown>) => void): void;
  postMessage(message: unknown, transfer?: Transferable[]): void;
}

/** The shortest time between two reports of progress, in milliseconds. */
const PAUSE = 50;

function isCall(data: unknown): data is WorkerCall {
  const call = data as Partial<WorkerCall> | null;
  return typeof call === "object" && call?.glowyx === "call" && typeof call.id === "number";
}

function describe(thrown: unknown): WorkerFailure {
  // By its fields and not with instanceof, which says no to an error of another frame or realm.
  const { name, message, stack } = (thrown ?? {}) as Partial<Error>;
  if (typeof message !== "string") return { name: "Error", message: String(thrown) };
  return {
    name: typeof name === "string" ? name : "Error",
    message,
    ...(typeof stack === "string" && { stack }),
  };
}

/**
 * Stands in a worker's own file, as its only call: takes what `useWorker` sends, does `work` with it
 * and sends the answer back. One call at a time, in the order they came.
 *
 * `progress` tells the page how far it is, from 0 to 1. `transfer` names the buffers in the output to
 * hand over instead of copying them. An error is sent to the page as well.
 */
export function answerCalls<Input, Output>(
  work: (input: Input, tools: { progress: (value: number) => void }) => Output | Promise<Output>,
  { transfer }: { transfer?: ((output: Output) => Transferable[]) | undefined } = {},
): void {
  const scope = globalThis as unknown as WorkerScope;
  // Only a worker of one page has this name. A shared worker or a service worker can't answer so.
  if (!scope.DedicatedWorkerGlobalScope) {
    throw new Error(
      'Glowyx UI: answerCalls runs only in a worker. Its file was probably imported: start it with new Worker(new URL("./sum.worker.ts", import.meta.url), { type: "module" }), and import nothing but types from it.',
    );
  }

  const reply = (message: WorkerReply<Output>, buffers: Transferable[] = []) =>
    scope.postMessage(message, buffers);

  async function answer({ id, input }: WorkerCall<Input>): Promise<void> {
    let sent = Number.NEGATIVE_INFINITY;
    let last: number | undefined;
    let done = false;
    const progress = (value: number) => {
      const share = Math.min(1, Math.max(0, value));
      // Somebody may still report when the answer is long there, or divide by a total of 0.
      if (done || Number.isNaN(share) || share === last) return;
      const now = performance.now();
      if (share < 1 && now - sent < PAUSE) return;
      sent = now;
      last = share;
      reply({ glowyx: "progress", id, value: share });
    };

    try {
      const output = await work(input, { progress });
      done = true;
      const buffers = transfer?.(output);
      try {
        reply({ glowyx: "answer", id, output }, buffers);
      } catch (thrown) {
        const { name, message } = describe(thrown);
        const reason = `Glowyx UI: the worker's result can't be sent to the page. It may hold only plain data, no functions and no elements. ${message}`;
        reply({ glowyx: "error", id, error: { name, message: reason } });
      }
    } catch (thrown) {
      done = true;
      reply({ glowyx: "error", id, error: describe(thrown) });
    }
  }

  let before = Promise.resolve();
  scope.addEventListener("message", ({ data }) => {
    if (!isCall(data)) return;
    before = before.then(() => answer(data as WorkerCall<Input>));
  });
}

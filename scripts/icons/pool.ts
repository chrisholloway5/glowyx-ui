/** Works on many drawings at once, in a few threads of their own. */
import { availableParallelism } from "node:os";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";

/** Enough for a whole set in about a minute, and few enough to go on working beside it. */
const THREADS = Math.min(4, availableParallelism());
/** So many at a time go to a thread. */
const BATCH = 24;

type Task<T> = (id: string, folder: string) => T | Promise<T>;

/**
 * Calls a function for each id, and gives what it returns in the same order. `module` exports the
 * function under its own name, for the threads. A few are done here, because starting a thread takes
 * a second.
 */
export async function forEach<T>(
  module: URL,
  task: Task<T>,
  ids: readonly string[],
  folder: string,
  { threads = THREADS, onDone }: { threads?: number; onDone?: (count: number) => void } = {},
): Promise<T[]> {
  if (ids.length <= BATCH * 2 || threads < 2) {
    const found: T[] = [];
    for (const id of ids) found.push(await task(id, folder));
    return found;
  }
  const found = new Array<T>(ids.length);
  let next = 0;
  let done = 0;
  await Promise.all(
    Array.from(
      { length: Math.min(threads, Math.ceil(ids.length / BATCH)) },
      () =>
        new Promise<void>((resolve, reject) => {
          const worker = new Worker(new URL(import.meta.url), {
            workerData: { module: module.href, name: task.name, folder },
          });
          const give = () => {
            if (next >= ids.length) {
              worker.postMessage(undefined);
              return;
            }
            worker.postMessage({ from: next, ids: ids.slice(next, next + BATCH) });
            next += BATCH;
          };
          worker.on("message", ({ from, values }: { from: number; values: T[] }) => {
            values.forEach((value, at) => {
              found[from + at] = value;
            });
            done += values.length;
            onDone?.(done);
            give();
          });
          worker.on("error", reject);
          worker.on("exit", (code) =>
            code === 0 ? resolve() : reject(new Error("A thread broke")),
          );
          give();
        }),
    ),
  );
  return found;
}

if (!isMainThread && parentPort && workerData?.module) {
  const port = parentPort;
  const { module, name, folder } = workerData as { module: string; name: string; folder: string };
  const task = import(module).then((all) => all[name] as Task<unknown>);
  port.on("message", async (batch?: { from: number; ids: string[] }) => {
    if (!batch) {
      port.close();
      return;
    }
    const run = await task;
    const values: unknown[] = [];
    for (const id of batch.ids) values.push(await run(id, folder));
    port.postMessage({ from: batch.from, values });
  });
}

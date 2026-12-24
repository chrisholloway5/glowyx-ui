/** Works through a queue, some at a time, and tries again what failed. */

/** What became of a queue: the ids that are done, and a line for each that failed for good. */
export interface Worked {
  done: string[];
  failed: string[];
}

/**
 * Does the work for each of these, `atOnce` at a time. What fails is tried once more at the end, with
 * nothing beside it: a page may only have waited for too long. Begins nothing once it is `late`.
 */
export async function workThrough<T extends { id: string }>(
  items: readonly T[],
  work: (item: T) => Promise<void>,
  { atOnce, late = () => false }: { atOnce: number; late?: () => boolean },
): Promise<Worked> {
  const done: string[] = [];
  const failed = new Map<string, string>();
  const workOn = async (queue: T[]) => {
    for (let item = queue.shift(); item && !late(); item = queue.shift()) {
      try {
        await work(item);
        done.push(item.id);
        failed.delete(item.id);
      } catch (error) {
        const [line = ""] = String(error instanceof Error ? error.message : error).split("\n");
        failed.set(item.id, line);
      }
    }
  };
  const queue = [...items];
  await Promise.all(Array.from({ length: atOnce }, () => workOn(queue)));
  await workOn(items.filter(({ id }) => failed.has(id)));
  return { done, failed: Array.from(failed, ([id, line]) => `${id}: ${line}`) };
}

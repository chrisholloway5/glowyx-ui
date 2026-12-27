import { stampOf } from "./stamp-text.js";
import type { InstantLike } from "./time-zone.js";

/** What of a viewer counts here. */
interface Person {
  id: string;
  doing: "reading" | "writing";
  part?: string | undefined;
  idle?: boolean | undefined;
}

export const isWriting = ({ doing, idle }: Person) => doing === "writing" && !idle;

const rank = (person: Person) => (person.idle ? 0 : isWriting(person) ? 2 : 1);

/** Each person once. Who is there twice, in two tabs, is what they are in the livelier one. */
export function peopleOf<Viewer extends Person>(entries: readonly Viewer[]): Viewer[] {
  const best = new Map<string, Viewer>();
  for (const entry of entries) {
    const last = best.get(entry.id);
    if (!last || rank(entry) > rank(last)) best.set(entry.id, entry);
  }
  return [...best.values()];
}

/** In the order of their ids in `order`. */
export function inOrder<Viewer extends Person>(
  entries: readonly Viewer[],
  order: readonly string[],
): Viewer[] {
  const places = new Map(order.map((id, at) => [id, at]));
  const placeOf = ({ id }: Viewer) => places.get(id) ?? 0;
  return [...entries].sort((a, b) => placeOf(a) - placeOf(b));
}

/** A part that the app has named, and not a name that every object has. */
export const partOf = (parts: Readonly<Record<string, string>>, id: string | undefined) =>
  id !== undefined && Object.hasOwn(parts, id) ? parts[id] : undefined;

/**
 * When somebody came, never later than now: the clock of a server may be ahead. By the clock of the
 * device, as the server's time is that of the opening of the page.
 */
export function cameAt(since: InstantLike | undefined): number | null {
  const at = stampOf(since);
  return at === null ? null : Math.min(at, Date.now());
}

const PAUSE = 10_000;

/**
 * Finds who begins to write in the reader's part, one in ten seconds. Whoever else began meanwhile
 * waits, and is told if they still write. Somebody whose connection breaks for a moment doesn't begin
 * again by coming back. `again` is the time after which to ask once more.
 */
export function writingNews<Viewer extends Person>() {
  let before: ReadonlySet<string> | null = null;
  let waiting: readonly string[] = [];
  let told = Number.NEGATIVE_INFINITY;
  const stopped = new Map<string, number>();

  return (
    entries: readonly Viewer[],
    isOwn: (part: string | undefined) => boolean,
    now: number,
  ): { tell?: Viewer | undefined; again?: number | undefined } => {
    const writers = entries.filter(isWriting);
    const ids = new Set(writers.map(({ id }) => id));
    for (const id of before ?? []) if (!ids.has(id)) stopped.set(id, now);
    // The clock may have been set back.
    told = Math.min(told, now);
    const isBack = (id: string) => {
      const ago = now - (stopped.get(id) ?? Number.NEGATIVE_INFINITY);
      return ago >= 0 && ago < PAUSE;
    };

    // Among all who write, wherever: moving into somebody's part is not their beginning.
    const here = writers.filter(({ part }) => isOwn(part));
    const last = before;
    const fresh = here.filter(({ id }) => last && !last.has(id) && !isBack(id));
    before = ids;
    waiting = [...waiting, ...fresh.map(({ id }) => id)].filter(
      (id, at, all) =>
        all.indexOf(id) === at && (isBack(id) || here.some((writer) => writer.id === id)),
    );

    const tell = here.find(({ id }) => waiting.includes(id));
    if (!tell) return {};
    const left = told + PAUSE - now;
    if (left > 0) return { again: left };
    told = now;
    waiting = waiting.filter((id) => id !== tell.id);
    return { tell, again: waiting.length > 0 ? PAUSE : undefined };
  };
}

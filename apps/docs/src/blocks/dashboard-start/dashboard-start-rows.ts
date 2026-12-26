import { toWallTime } from "glowyx-ui";
import { useRef, useState } from "react";
import type { Event, Recent, Waiting } from "./dashboard-start-data";

/** By the day it is due, then what has waited longest. What is due on no day comes last. */
export function inOrder(rows: readonly Waiting[]): Waiting[] {
  return [...rows].sort(
    (a, b) =>
      (a.due ?? "9999").localeCompare(b.due ?? "9999") ||
      Date.parse(a.since) - Date.parse(b.since) ||
      // Of two that are alike the same one always comes first, or a newer list would swap them.
      a.id.localeCompare(b.id),
  );
}

/** The last ones first, each thing once, and none that has gone. */
export function lastOf(rows: readonly Recent[], limit: number): Recent[] {
  const seen = new Set<string>();
  return [...rows]
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .filter(({ id, isGone }) => {
      if (isGone || seen.has(id)) return false;
      seen.add(id);
      return true;
    })
    .slice(0, limit);
}

export interface Planned {
  event: Event;
  /** Neither has one that takes the whole day. */
  from: string | null;
  to: string | null;
  phase: "over" | "running" | "ahead";
}

/** What there is on this day where the person is, in the order of time. What takes all day comes first. */
export function planOf(events: readonly Event[], now: number, zone: string): Planned[] {
  const today = toWallTime(now, zone).slice(0, 10);
  return events
    .map((event): Planned & { day: string; last: string } => {
      const { start, end } = event;
      if (start.length === 10) {
        return { event, from: null, to: null, phase: "running", day: start, last: end ?? start };
      }
      const [from, to] = [toWallTime(start, zone), end ? toWallTime(end, zone) : null];
      const phase =
        now >= Date.parse(end ?? start) ? "over" : now >= Date.parse(start) ? "running" : "ahead";
      return { event, from, to, phase, day: from.slice(0, 10), last: (to ?? from).slice(0, 10) };
    })
    .filter(({ day, last }) => day <= today && today <= last)
    .sort((a, b) => (a.from ?? "").localeCompare(b.from ?? ""))
    .map(({ event, from, to, phase }) => ({ event, from, to, phase }));
}

export interface WaitingRow {
  item: Waiting;
  phase: "open" | "busy" | "done" | "undoing";
  problem?: string | undefined;
}

type Deed = Omit<WaitingRow, "problem">;

/**
 * The rows, with those that were done here. They keep their place until the page is opened again, also when a
 * newer list leaves them out, so that nothing slips under the pointer.
 */
export function useWaiting(items: readonly Waiting[]) {
  const [deeds, setDeeds] = useState<Readonly<Record<string, Deed>>>({});
  const [problems, setProblems] = useState<Readonly<Record<string, string | undefined>>>({});
  // The state is a render late for a second press.
  const busy = useRef(new Set<string>());

  const kept = Object.values(deeds)
    .filter(({ item, phase }) => phase !== "open" && !items.some(({ id }) => id === item.id))
    .map(({ item }) => item);
  const rows = inOrder([...items, ...kept]).map(
    (item): WaitingRow => ({
      item,
      phase: deeds[item.id]?.phase ?? "open",
      problem: problems[item.id],
    }),
  );

  /** Tells whether it worked, or `null` when it is on its way already. */
  async function run(
    item: Waiting,
    [during, after, before]: readonly [Deed["phase"], Deed["phase"], Deed["phase"]],
    work: () => unknown,
    problem: string,
  ): Promise<boolean | null> {
    const { id } = item;
    if (busy.current.has(id)) return null;
    busy.current.add(id);
    const set = (phase: Deed["phase"]) => setDeeds((last) => ({ ...last, [id]: { item, phase } }));
    setProblems((last) => ({ ...last, [id]: undefined }));
    set(during);
    try {
      await work();
      set(after);
      return true;
    } catch {
      set(before);
      setProblems((last) => ({ ...last, [id]: problem }));
      return false;
    } finally {
      busy.current.delete(id);
    }
  }

  return {
    rows,
    finish: (item: Waiting, work: () => unknown, problem: string) =>
      run(item, ["busy", "done", "open"], work, problem),
    reopen: (item: Waiting, work: () => unknown, problem: string) =>
      run(item, ["undoing", "open", "done"], work, problem),
  };
}

/** The same ids, with one of them moved by a place. */
export function movedBy(ids: readonly string[], id: string, by: -1 | 1): string[] {
  const next = [...ids];
  const at = next.indexOf(id);
  const to = at + by;
  if (at < 0 || to < 0 || to >= next.length) return next;
  next.splice(at, 1);
  next.splice(to, 0, id);
  return next;
}

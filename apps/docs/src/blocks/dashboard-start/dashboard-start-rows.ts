import { toWallTime } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";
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
      // What ends at midnight ends with its own day, not on the next.
      const lastMoment = end ? Math.max(Date.parse(start), Date.parse(end) - 1) : start;
      const phase =
        now >= Date.parse(end ?? start) ? "over" : now >= Date.parse(start) ? "running" : "ahead";
      return {
        event,
        from,
        to,
        phase,
        day: from.slice(0, 10),
        last: toWallTime(lastMoment, zone).slice(0, 10),
      };
    })
    .filter(({ day, last }) => day <= today && today <= last)
    .sort((a, b) => (a.from ?? "").localeCompare(b.from ?? ""))
    .map(({ event, from, to, phase }) => ({ event, from, to, phase }));
}

type Phase = "open" | "busy" | "done" | "undoing";

export interface WaitingRow {
  item: Waiting;
  phase: Phase;
  problem?: string | undefined;
}

/** What became of a press: `problem` is why it didn't work, and `null` where there is nothing to say of it. */
export type Outcome = { isDone: true } | { isDone: false; problem: string | null };

/**
 * Does it, and hears the answer. A server says no by a promise that is rejected, or as to the forms of this
 * library, with `{ ok: false }`: to take that for a yes would be a lie.
 */
async function outcomeOf(work: () => unknown, problem: string): Promise<Outcome> {
  try {
    const answer = (await work()) as
      | { ok?: unknown; message?: unknown; canceled?: unknown }
      | null
      | undefined;
    if (answer?.ok !== false) return { isDone: true };
    // Called off by the person, such as at the question who is there.
    if (answer.canceled) return { isDone: false, problem: null };
    return { isDone: false, problem: String(answer.message || problem) };
  } catch {
    return { isDone: false, problem };
  }
}

const noneReopened = { list: "", ids: [] };

/**
 * The rows, with those that were done here. They keep their place until the page is opened again, also when a
 * newer list leaves them out, so that nothing slips under the pointer.
 */
export function useWaiting(items: readonly Waiting[]) {
  const [deeds, setDeeds] = useState<Readonly<Record<string, WaitingRow>>>({});
  /** Rows opened again that the list lacks. Until there is another list they stay. */
  const [reopened, setReopened] = useState<{ list: string; ids: readonly string[] }>(noneReopened);
  // The state is a render late for a second press.
  const busy = useRef(new Set<string>());

  const listed = items.map(({ id, since }) => `${id} ${since}`).join("\n");
  const latest = useRef(listed);
  useEffect(() => {
    latest.current = listed;
  });
  if (reopened.ids.length > 0 && reopened.list !== listed) setReopened(noneReopened);

  const kept = Object.values(deeds)
    .filter(
      ({ item, phase }) =>
        (phase !== "open" || reopened.ids.includes(item.id)) &&
        !items.some(({ id }) => id === item.id),
    )
    .map(({ item }) => item);
  const rows = inOrder([...items, ...kept]).map((item): WaitingRow => {
    const deed = deeds[item.id];
    // The same thing that waits again later is a new one.
    return deed?.item.since === item.since ? { ...deed, item } : { item, phase: "open" };
  });

  /** Tells what became of it. While it is on its way already there is nothing to say. */
  async function run(
    item: Waiting,
    [during, after, before]: readonly [Phase, Phase, Phase],
    work: () => unknown,
    problem: string,
  ): Promise<Outcome> {
    const { id } = item;
    if (busy.current.has(id)) return { isDone: false, problem: null };
    busy.current.add(id);
    const set = (phase: Phase, why?: string | null) =>
      setDeeds((last) => ({ ...last, [id]: { item, phase, problem: why ?? undefined } }));
    set(during);
    const outcome = await outcomeOf(work, problem);
    busy.current.delete(id);
    if (outcome.isDone) {
      set(after);
      if (after === "open") setReopened(({ ids }) => ({ list: latest.current, ids: [...ids, id] }));
    } else set(before, outcome.problem);
    return outcome;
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

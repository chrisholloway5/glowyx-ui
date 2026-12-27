/** The colour that each chosen series keeps while others come and go. */
import { useState } from "react";
import { seriesStyle } from "./chart-marks.js";

interface Slots {
  /** The colour's number of those that are chosen now. */
  now: ReadonlyMap<string, number>;
  /** What each had last, so that it comes back with it. */
  had: ReadonlyMap<string, number>;
}

function assign(before: Slots, ids: readonly string[]): Slots {
  const now = new Map<string, number>();
  const taken = new Set<number>();
  for (const id of ids) {
    const slot = before.now.get(id);
    if (slot === undefined) continue;
    now.set(id, slot);
    taken.add(slot);
  }
  for (const id of ids) {
    if (now.has(id)) continue;
    let slot = before.had.get(id);
    if (slot === undefined || taken.has(slot)) {
      slot = 0;
      while (taken.has(slot)) slot++;
    }
    now.set(id, slot);
    taken.add(slot);
  }
  const same =
    now.size === before.now.size && [...now].every(([id, slot]) => before.now.get(id) === slot);
  return same ? before : { now, had: new Map([...before.had, ...now]) };
}

const none: Slots = { now: new Map(), had: new Map() };

/**
 * The colour of each of these series, to hand to your chart. A series keeps its colour for as long as it is in the
 * list, and gets it back when it comes again, unless another has it by then.
 */
export function useSeriesColors(ids: readonly string[]): Record<string, string> {
  const [held, setHeld] = useState(() => assign(none, ids));
  const next = assign(held, ids);
  // While drawing, so that no frame shows a new series without its colour.
  if (next !== held) setHeld(next);
  return Object.fromEntries([...next.now].map(([id, slot]) => [id, seriesStyle(slot).color]));
}

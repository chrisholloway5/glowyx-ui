import { addDays, type PlainDate } from "./date-utils.js";
import { dayBounds, epochOf, type TimeZoneId, toWallTime } from "./time-zone.js";

/** On which days the free times of an appointment fall, and which moments a month asks for. */

/** From a moment up to another, which isn't in it any more. Both are ISO texts in UTC. */
export interface AppointmentRange {
  start: string;
  end: string;
}

/** What there has to be of a slot. It may have more, which is kept. */
export interface SlotLike {
  start: string;
  end?: string | undefined;
  disabled?: boolean | undefined;
  /** With `0` it is taken. */
  seats?: number | undefined;
}

/** A slot whose moment has been read. */
export type ReadSlot<Slot extends SlotLike = SlotLike> = Slot & {
  /** Its start in milliseconds. */
  at: number;
  isFree: boolean;
};

/**
 * The moments of the days from `first` to `last` on the clocks of a zone. `more` days are added at
 * either end: with one, the same slots are enough when the reader changes the zone.
 */
export function momentsOf(
  first: PlainDate,
  last: PlainDate,
  zone: TimeZoneId,
  more = 0,
): AppointmentRange {
  return {
    start: dayBounds(addDays(first, -more), zone).start,
    end: dayBounds(addDays(last, more), zone).end,
  };
}

/** Whether nothing of `needed` lies outside `range`. */
export const coversDays = (range: AppointmentRange, needed: AppointmentRange): boolean =>
  epochOf(range.start) <= epochOf(needed.start) && epochOf(range.end) >= epochOf(needed.end);

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const said = new Set<string>();

function warn(message: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  if (said.has(message)) return;
  said.add(message);
  console.warn(`Glowyx UI: ${message}`);
}

/** In order, without what is no moment and without the second of two at one moment. */
export function readSlots<Slot extends SlotLike>(
  slots: readonly (string | Slot)[],
): ReadSlot<Slot | SlotLike>[] {
  const found = new Map<number, ReadSlot<Slot | SlotLike>>();
  for (const each of slots) {
    const slot: Slot | SlotLike = typeof each === "string" ? { start: each } : each;
    try {
      const at = epochOf(slot.start);
      const isFree = slot.disabled !== true && !(slot.seats !== undefined && slot.seats <= 0);
      // Two people may offer the same time, and one of them is free.
      if (!found.get(at)?.isFree) found.set(at, { ...slot, at, isFree });
    } catch (error) {
      warn(`AppointmentPicker leaves out a time: ${(error as Error).message}`);
    }
  }
  return [...found.values()].sort((a, b) => a.at - b.at);
}

type Days = ReadonlyMap<PlainDate, readonly ReadSlot[]>;
const kept = new WeakMap<readonly ReadSlot[], { zone: TimeZoneId; days: Days }>();

/**
 * The slots by the day that they fall on in a zone. The answer is kept with the list: a month has
 * hundreds of them, and a page asks again every minute.
 */
export function slotsByDay<Slot extends ReadSlot>(
  slots: readonly Slot[],
  zone: TimeZoneId,
): ReadonlyMap<PlainDate, readonly Slot[]> {
  const known = kept.get(slots);
  if (known?.zone === zone) return known.days as ReadonlyMap<PlainDate, readonly Slot[]>;
  const days = new Map<PlainDate, Slot[]>();
  for (const slot of slots) {
    const day = toWallTime(slot.at, zone).slice(0, 10);
    const found = days.get(day);
    if (found) found.push(slot);
    else days.set(day, [slot]);
  }
  kept.set(slots, { zone, days });
  return days;
}

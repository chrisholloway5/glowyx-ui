"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  type AppointmentRange,
  coversDays,
  momentsOf,
  type ReadSlot,
  readSlots,
  type SlotLike,
  slotsByDay,
} from "../lib/appointment-days.js";
import type { PlainDate, PlainMonth } from "../lib/date-utils.js";
import type { TimeZoneId } from "../lib/time-zone.js";
import { useStableCallback } from "./use-stable-callback.js";

/** A month that is wanted. It has its days with it, as not every calendar is the Gregorian one. */
export interface AppointmentMonth {
  month: PlainMonth;
  first: PlainDate;
  last: PlainDate;
}

type Given<Slot> = readonly (string | Slot)[];

export interface UseAppointmentSlotsOptions<Slot extends SlotLike> {
  /** All there are, in place of `load`. `null` while they aren't there yet. */
  slots?: Given<Slot> | null | undefined;
  /** Asks your server for the slots that begin in a range. The newest function is used. */
  load?:
    | ((
        range: AppointmentRange,
        context: { signal: AbortSignal },
      ) => Promise<Given<Slot>> | Given<Slot>)
    | undefined;
  /** The months in view. */
  wanted: readonly AppointmentMonth[];
  timeZone: TimeZoneId;
  /** Gets what `load` threw. */
  onError?: ((error: unknown) => void) | undefined;
}

export interface AppointmentSlots<Slot extends SlotLike> {
  stateOf: (month: PlainMonth) => "loading" | "ready" | "error";
  /** The slots of a day in its month, taken ones too. None while nobody knows. */
  slotsOn: (month: PlainMonth, date: PlainDate) => readonly ReadSlot<Slot | SlotLike>[];
  /** All days with slots, when they are given and not loaded. */
  given: ReadonlyMap<PlainDate, readonly ReadSlot<Slot | SlotLike>[]> | null;
  /** Asks again for what has failed. */
  retry: () => void;
  /** Asks anew for the months in view. The old slots stay until the new ones are there. */
  refresh: () => void;
  /** Call it when other months come into view: what is too old by then is loaded again. */
  turn: () => void;
}

/** How long a month is kept that was loaded once. */
const KEPT = 5 * 60_000;

interface Answer<Slot extends SlotLike> {
  range: AppointmentRange;
  slots: readonly ReadSlot<Slot | SlotLike>[];
  /** When it came. */
  at: number;
}

const none: readonly never[] = [];

/**
 * The free slots of the months in view: one request for each month, called off when the month is left
 * behind, so that a late answer never takes the place of a newer one. Nothing is asked twice within
 * five minutes.
 */
export function useAppointmentSlots<Slot extends SlotLike = SlotLike>({
  slots,
  load,
  wanted,
  timeZone,
  onError,
}: UseAppointmentSlotsOptions<Slot>): AppointmentSlots<Slot> {
  const [answers, setAnswers] = useState<ReadonlyMap<PlainMonth, Answer<Slot>>>(() => new Map());
  const [failed, setFailed] = useState<ReadonlySet<PlainMonth>>(() => new Set());
  const running = useRef(
    new Map<PlainMonth, { controller: AbortController; range: AppointmentRange }>(),
  );

  const key = wanted.map(({ month }) => month).join(" ");
  // biome-ignore lint/correctness/useExhaustiveDependencies: the months by their names
  const needed = useMemo(
    () => new Map(wanted.map((each) => [each.month, momentsOf(each.first, each.last, timeZone)])),
    // eslint-disable-next-line -- the months by their names
    [key, timeZone],
  );
  const answerFor = (month: PlainMonth) => {
    const answer = answers.get(month);
    const needs = needed.get(month);
    // Another zone may need moments that weren't asked for.
    return answer && (!needs || coversDays(answer.range, needs)) ? answer : undefined;
  };

  const ask = useStableCallback((each: AppointmentMonth) => {
    const { month } = each;
    running.current.get(month)?.controller.abort();
    const controller = new AbortController();
    const { signal } = controller;
    const range = momentsOf(each.first, each.last, timeZone, 1);
    running.current.set(month, { controller, range });
    // In a promise's function, so that one that throws at once counts as a failure too.
    new Promise<Given<Slot>>((resolve) => resolve(load?.(range, { signal }) ?? none)).then(
      (slots) => {
        // Its own signal says whether the answer still counts, heeded or not.
        if (signal.aborted) return;
        running.current.delete(month);
        const answer = { range, slots: readSlots(slots), at: Date.now() };
        setAnswers((last) => new Map(last).set(month, answer));
      },
      (error: unknown) => {
        if (signal.aborted) return;
        running.current.delete(month);
        setFailed((last) => new Set(last).add(month));
        onError?.(error);
      },
    );
  });

  const isLoaded = load !== undefined && slots === undefined;
  const look = useStableCallback(() => {
    for (const [month, { controller, range }] of running.current) {
      const needs = isLoaded ? needed.get(month) : undefined;
      if (needs && coversDays(range, needs)) continue;
      controller.abort();
      running.current.delete(month);
    }
    if (!isLoaded) return;
    for (const each of wanted) {
      const { month } = each;
      if (!running.current.has(month) && !failed.has(month) && !answerFor(month)) ask(each);
    }
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: what makes it look again
  useEffect(look, [needed, answers, failed, isLoaded, look]);
  useEffect(() => {
    const { current } = running;
    return () => {
      for (const { controller } of current.values()) controller.abort();
      current.clear();
    };
  }, []);

  // Also for a promise that ends when other months are in view.
  const refresh = useStableCallback(() => {
    if (isLoaded) for (const each of wanted) ask(each);
  });

  const read = useMemo(() => (slots ? readSlots(slots) : null), [slots]);
  const given = read && slotsByDay(read, timeZone);

  return {
    stateOf: (month) => {
      if (!isLoaded) return given ? "ready" : "loading";
      return answerFor(month) ? "ready" : failed.has(month) ? "error" : "loading";
    },
    slotsOn: (month, date) => {
      if (!isLoaded) return given?.get(date) ?? none;
      const answer = answerFor(month);
      return (answer && slotsByDay(answer.slots, timeZone).get(date)) ?? none;
    },
    given,
    retry: () => setFailed(new Set()),
    refresh,
    turn: () => {
      const now = Date.now();
      setFailed(new Set());
      setAnswers((last) => new Map([...last].filter(([, { at }]) => now - at < KEPT)));
    },
  };
}

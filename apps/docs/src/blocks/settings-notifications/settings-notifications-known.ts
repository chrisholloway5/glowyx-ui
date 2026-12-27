"use client";

import {
  type FormResult,
  type PreferenceMatrixCell,
  type PreferenceMatrixValue,
  secondsToWait,
} from "glowyx-ui";
import { useState } from "react";
import type { Notifications, labels as ourLabels } from "./settings-notifications-data";

/** One tick that was changed. */
export interface Tick {
  row: string;
  way: string;
  isOn: boolean;
}

export const cellOf = ({ row, way }: Pick<Tick, "row" | "way">): PreferenceMatrixCell =>
  `${row}:${way}`;

export const placeOf = (cell: string) => {
  const at = cell.lastIndexOf(":");
  return { row: cell.slice(0, at), way: cell.slice(at + 1) };
};

export const withTicks = (on: PreferenceMatrixValue, ticks: readonly Tick[]) => {
  const next = { ...on };
  for (const { row, way, isOn } of ticks) next[row] = { ...next[row], [way]: isOn };
  return next;
};

/** Why it didn't work, in words. `otherwise` is for an answer without any, and for none at all. */
export const whyNot = (
  { message, errors, retryAfter }: Extract<FormResult, { ok: false }>,
  labels: typeof ourLabels,
  otherwise: string,
) =>
  message ||
  Object.values(errors ?? {})[0] ||
  (secondsToWait(retryAfter) === undefined ? otherwise : labels.wait);

const same = (one: unknown, other: unknown) => JSON.stringify(one) === JSON.stringify(other);

/** `newer`, with what `mine` has changed of `before`. */
export const merged = <Value extends object>(mine: Value, before: Value, newer: Value): Value => {
  const next = { ...newer };
  for (const key of Object.keys(newer) as (keyof Value)[]) {
    if (!same(mine[key], before[key])) next[key] = mine[key];
  }
  return next;
};

type Rest = Omit<Notifications, "on">;

interface Here {
  of: Notifications;
  on: Readonly<Record<string, Tick>>;
  rest: Partial<Rest>;
}

/**
 * What was changed here lies over what the page hands in, each tick for itself. It is over once the
 * page says something newer of that tick, and doesn't come back.
 */
export function useKnown(given: Notifications) {
  const [here, setHere] = useState<Here>({ of: given, on: {}, rest: {} });
  if (here.of !== given) {
    const isOn = (from: Notifications, { row, way }: Tick) => from.on[row]?.[way] === true;
    setHere({
      of: given,
      on: Object.fromEntries(
        Object.entries(here.on).filter(([, tick]) => isOn(here.of, tick) === isOn(given, tick)),
      ),
      rest: Object.fromEntries(
        Object.entries(here.rest).filter(([key]) =>
          same(here.of[key as keyof Rest], given[key as keyof Rest]),
        ),
      ),
    });
  }
  return {
    known: {
      ...given,
      ...here.rest,
      on: withTicks(given.on, Object.values(here.on)),
    } as Notifications,
    setRest: (rest: Partial<Rest>) =>
      setHere((before) => ({ ...before, rest: { ...before.rest, ...rest } })),
    setTicks: (ticks: readonly Tick[]) =>
      setHere((before) => ({
        ...before,
        on: { ...before.on, ...Object.fromEntries(ticks.map((tick) => [cellOf(tick), tick])) },
      })),
    /** Only these go back, and only where the page has said nothing newer. */
    takeBack: (ticks: readonly Tick[]) =>
      setHere((before) => ({
        ...before,
        on: Object.fromEntries(
          Object.entries(before.on).map(([cell, tick]) =>
            ticks.includes(tick) ? [cell, { ...tick, isOn: !tick.isOn }] : [cell, tick],
          ),
        ),
      })),
  };
}

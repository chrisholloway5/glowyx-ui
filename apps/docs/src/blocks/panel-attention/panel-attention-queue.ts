"use client";

import { addDays, daysBetween, startOfWeek, toInstant, toWallTime } from "glowyx-ui";
import { useEffect, useState } from "react";
import type { Attention, Later } from "./panel-attention-data";

export type How = "act" | "later" | "dismiss";

/** What somebody here has done with a row. Without one it is open. */
export interface Deed {
  how: How;
  phase: "busy" | "done" | "undoing";
  /** Until when it was put off. */
  until?: string;
}

export interface Row {
  key: string;
  item: Attention;
  deed?: Deed | undefined;
  /** What went wrong with the last press. */
  problem?: string | undefined;
  /** The list doesn't have it any more, and nobody here has done it. */
  isGone: boolean;
}

const ranks = { now: 0, today: 1, soon: 2 };

/** The same thing that comes up again later is a new one. */
const keyOf = ({ id, since }: Attention) => `${id} ${since}`;

/** The most urgent first, and among those the one that has waited longest. */
export const inOrder = (items: readonly Attention[]) =>
  [...items].sort(
    (a, b) => ranks[a.urgency] - ranks[b.urgency] || Date.parse(a.since) - Date.parse(b.since),
  );

/** The moment that a choice of the menu means, as an ISO text. */
export function momentOf(choice: Later, now: number, zone: string): string {
  if ("hours" in choice) return new Date(now + choice.hours * 3_600_000).toISOString();
  const today = toWallTime(now, zone).slice(0, 10);
  const weekday = daysBetween(startOfWeek(today, 0), today);
  // On a Monday "Monday" is the next one.
  const days = "day" in choice ? choice.day : ((choice.weekday - weekday + 6) % 7) + 1;
  return toInstant(`${addDays(today, days)}T${choice.at}`, zone);
}

/** How long a handled row stays where it was, with its Undo. */
export const STAYS = 8000;

/**
 * The rows as somebody sees them, which isn't the list as the server has it: new ones wait until they are asked
 * for, and one that is handled keeps its place for a while. So nothing moves under a pointer.
 */
export function useQueue(items: readonly Attention[]) {
  const [seen, setSeen] = useState(items);
  const [known, setKnown] = useState(() => new Map(items.map((item) => [keyOf(item), item])));
  const [order, setOrder] = useState<readonly string[]>(() => inOrder(items).map(keyOf));
  const [deeds, setDeeds] = useState<Readonly<Record<string, Deed>>>({});
  const [problems, setProblems] = useState<Readonly<Record<string, string>>>({});
  /** Handled ones whose place is closed. */
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const [held, setHeld] = useState(false);

  // Worked out while rendering, so that no frame shows a row twice or not at all.
  if (seen !== items) {
    setSeen(items);
    setKnown((last) => new Map([...last, ...items.map((item) => [keyOf(item), item] as const)]));
  }
  const present = new Set(items.map(keyOf));
  const rows: Row[] = order.flatMap((key) => {
    const item = known.get(key);
    if (!item || closed.has(key)) return [];
    const deed = deeds[key];
    return [{ key, item, deed, problem: problems[key], isGone: !deed && !present.has(key) }];
  });
  const fresh = items.filter((item) => !order.includes(keyOf(item)));

  const takeFresh = () => {
    const open = rows.filter(({ deed, isGone }) => !deed && !isGone).map(({ item }) => item);
    const rest = rows.filter(({ deed, isGone }) => deed || isGone).map(({ key }) => key);
    setClosed((last) => new Set([...last, ...rest]));
    setOrder((last) => [
      ...inOrder([...open, ...fresh]).map(keyOf),
      ...last.filter((key) => deeds[key]),
    ]);
  };
  // Nobody can be disturbed where nothing stands.
  if (seen === items && rows.length === 0 && fresh.length > 0) takeFresh();

  const over = rows
    .filter(({ deed, isGone }) => isGone || deed?.phase === "done")
    .map(({ key }) => key)
    .join("\n");
  useEffect(() => {
    if (!over || held) return;
    const timer = setTimeout(
      () => setClosed((last) => new Set([...last, ...over.split("\n")])),
      STAYS,
    );
    return () => clearTimeout(timer);
  }, [over, held]);

  const setDeed = (key: string, deed: Deed | null) => setDeeds((last) => changed(last, key, deed));
  const setProblem = (key: string, problem: string | null) =>
    setProblems((last) => changed(last, key, problem));

  /** Does it, and tells whether it worked. */
  async function handle(
    { key }: Row,
    how: How,
    run: () => unknown,
    problem: string,
    until?: string,
  ): Promise<boolean> {
    // A second press while the first is on its way does nothing.
    if (deeds[key]) return false;
    setProblem(key, null);
    setDeed(key, { how, phase: "busy", ...(until && { until }) });
    try {
      await run();
      setDeed(key, { how, phase: "done", ...(until && { until }) });
      return true;
    } catch {
      setDeed(key, null);
      setProblem(key, problem);
      return false;
    }
  }

  async function undo({ key, deed }: Row, run: () => unknown, problem: string): Promise<boolean> {
    if (deed?.phase !== "done") return false;
    setProblem(key, null);
    setDeed(key, { ...deed, phase: "undoing" });
    try {
      await run();
      setDeed(key, null);
      setClosed((last) => new Set([...last].filter((one) => one !== key)));
      return true;
    } catch {
      setDeed(key, deed);
      setProblem(key, problem);
      return false;
    }
  }

  const handled: Row[] = order.flatMap((key) => {
    const [item, deed] = [known.get(key), deeds[key]];
    if (!item || !deed || !closed.has(key)) return [];
    return [{ key, item, deed, problem: problems[key], isGone: false }];
  });

  return {
    rows,
    fresh,
    takeFresh,
    /** What was handled here and has left the list. */
    handled,
    /** A pointer in the list or a focus on a handled row keeps all where it is. */
    hold: setHeld,
    handle,
    undo,
  };
}

/** The same with another value under this name, or without the name. */
function changed<Value>(
  last: Readonly<Record<string, Value>>,
  key: string,
  value: Value | null,
): Record<string, Value> {
  const next = { ...last };
  if (value === null) delete next[key];
  else next[key] = value;
  return next;
}

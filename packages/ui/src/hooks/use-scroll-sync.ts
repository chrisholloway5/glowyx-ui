"use client";

import { type RefObject, useEffect, useState } from "react";

export interface UseScrollSyncOptions {
  /** Which way the boxes follow each other. Default `"y"`. */
  axis?: "x" | "y" | "both" | undefined;
  /**
   * `"share"`: each is as far through as the one that is scrolled, for contents of different length.
   * `"distance"`: each is as many pixels from its start, for rows of the same height. Default `"share"`.
   */
  by?: "share" | "distance" | undefined;
  /** `false` lets go of them. Once it is `true` again, the others go to where the last one was scrolled. Default `true`. */
  enabled?: boolean | undefined;
}

interface Place {
  x: number;
  y: number;
}

const placeOf = (box: Element): Place => ({ x: box.scrollLeft, y: box.scrollTop });

const isNear = (a: Place, b: Place) => Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1;

function createSync() {
  /** The boxes, each with how to let go of it. */
  const boxes = new Map<Element, () => void>();
  /**
   * Where we have put each box, and how far it could be scrolled then. The browser tells of that later,
   * with a scroll event like any other.
   */
  const put = new Map<Element, { at: Place; room: Place }>();
  /** The one that was scrolled last. */
  let leader: Element | null = null;
  let axis: "x" | "y" | "both" = "y";
  let by: "share" | "distance" = "share";
  let enabled = true;

  /** How far a box can be scrolled each way that counts. */
  const roomOf = (box: Element): Place => ({
    x: axis === "y" ? 0 : Math.max(0, box.scrollWidth - box.clientWidth),
    y: axis === "x" ? 0 : Math.max(0, box.scrollHeight - box.clientHeight),
  });

  /** Brings the others to where the leader is. */
  function follow() {
    if (!enabled) put.clear();
    if (!enabled || !leader) return;
    const from = placeOf(leader);
    const all = roomOf(leader);
    // Below 0 is where Safari pulls a box for a moment beyond its start.
    const target = (at: number, whole: number, own: number) =>
      Math.max(0, by === "distance" ? at : (at / whole) * own);
    const signOf = (box: Element) => (getComputedStyle(box).direction === "rtl" ? -1 : 1);
    for (const box of boxes.keys()) {
      if (box === leader) continue;
      const own = roomOf(box);
      const to = placeOf(box);
      if (all.y && own.y) to.y = target(from.y, all.y, own.y);
      if (all.x && own.x) {
        // From right to left the start is on the right, and the way from there is below 0.
        to.x = signOf(box) * target(signOf(leader) * from.x, all.x, own.x);
      }
      // Whatever `scroll-behavior` the box has: one that glides would never catch up.
      box.scrollTo({ left: to.x, top: to.y, behavior: "instant" });
      // As the browser has it, which rounds, and stops at the end.
      put.set(box, { at: placeOf(box), room: own });
    }
  }

  function onScroll(box: Element) {
    const last = put.get(box);
    // No timer and no flag for our own scrolling: on a busy page its event comes late.
    if (last && isNear(placeOf(box), last.at)) return;
    const room = roomOf(box);
    // Its content has changed, and the browser has moved it for that. That is nobody's scrolling.
    if (last && !isNear(room, last.room)) {
      // Too short for where it stood, or what is seen was held in its place.
      if (last.at.y > room.y || Math.abs(last.at.x) > room.x) follow();
      else put.set(box, { at: placeOf(box), room });
      return;
    }
    put.delete(box);
    if (!room.x && !room.y) return;
    leader = box;
    follow();
  }

  function update(next: Array<Element | null>, options: UseScrollSyncOptions) {
    const before = [axis, by, enabled];
    ({ axis = "y", by = "share", enabled = true } = options);
    let isNew = [axis, by, enabled].some((value, index) => value !== before[index]);

    for (const [box, letGo] of boxes) {
      if (next.includes(box)) continue;
      letGo();
      boxes.delete(box);
      put.delete(box);
      if (leader === box) leader = null;
    }
    for (const box of next) {
      if (!box || boxes.has(box)) continue;
      const listener = () => onScroll(box);
      box.addEventListener("scroll", listener, { passive: true });
      boxes.set(box, () => box.removeEventListener("scroll", listener));
      isNew = true;
    }
    if (!isNew) return;
    leader ??= [...boxes.keys()].find((box) => box.scrollTop || box.scrollLeft) ?? null;
    follow();
  }

  return { update, stop: () => update([], {}) };
}

/**
 * Keeps two or more boxes that scroll in step, such as a text and its preview, or two versions side by
 * side. Whichever is scrolled leads, and the others follow in the same frame.
 */
export function useScrollSync(
  refs: ReadonlyArray<RefObject<Element | null>>,
  options: UseScrollSyncOptions = {},
): void {
  const [sync] = useState(createSync);

  // After each render, as a box may come later or be another one. The same ones change nothing.
  useEffect(() => {
    sync.update(
      refs.map((ref) => ref.current),
      options,
    );
  });
  useEffect(() => sync.stop, [sync]);
}

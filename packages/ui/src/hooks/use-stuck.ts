"use client";

import { type RefObject, useCallback, useState } from "react";
import { observeSize } from "../lib/observe-size.js";
import { useAttach } from "./use-attach.js";

/** The edge an element sticks to. `"start"` and `"end"` follow the direction of writing. */
export type StuckEdge = "top" | "bottom" | "start" | "end";

export interface UseStuckOptions {
  /** The edge that the element sticks to. Default `"top"`. */
  edge?: StuckEdge | undefined;
}

/** What browsers lose by rounding, in pixels. */
const ROUNDING = 0.5;

/**
 * Whether an element with `position: sticky` is stuck to its edge just now, such as for a shadow
 * under a header or beside a fixed column. It is `false` on a server, before the element is measured
 * and while there is none. The component renders only when the answer changes.
 */
export function useStuck(
  ref: RefObject<HTMLElement | null>,
  { edge = "top" }: UseStuckOptions = {},
): boolean {
  const [stuck, setStuck] = useState(false);

  const attach = useCallback(
    (element: HTMLElement) => {
      const vertical = edge === "top" || edge === "bottom";
      const parent = element.parentElement;
      // Where it stands in its parent, which goes along with it when a box further out scrolls.
      const place = () => {
        const own = element.getBoundingClientRect();
        const around = parent?.getBoundingClientRect() ?? own;
        return vertical
          ? own.top - around.top + (parent?.scrollTop ?? 0)
          : own.left - around.left + (parent?.scrollLeft ?? 0);
      };
      /** How much there is to scroll in a parent that scrolls. */
      const extent = () => (vertical ? parent?.scrollHeight : parent?.scrollWidth);
      let known = extent();
      let last = false;
      let still = 0;
      let forwards = true;

      const look = () => {
        // At the near edge sticking moves it on from its place, at the far edge back.
        const moved = forwards ? place() - still : still - place();
        const next = moved > ROUNDING;
        if (next === last) return;
        last = next;
        setStuck(next);
      };

      /** The place it has without sticking. Nothing is painted in between. */
      const measure = () => {
        const { style } = element;
        const [value, priority] = [
          style.getPropertyValue("position"),
          style.getPropertyPriority("position"),
        ];
        style.setProperty("position", "static", "important");
        still = place();
        known = extent();
        style.setProperty("position", value, priority);
        const rtl = !vertical && getComputedStyle(element).direction === "rtl";
        forwards = edge === "top" || edge === (rtl ? "end" : "start");
        look();
      };

      const scrolled = () => {
        // What stands before it in a box that keeps its size may have grown, which nobody tells. It isn't
        // measured at every scrolling: Safari then stops holding what is seen in its place.
        if (extent() === known) look();
        else measure();
      };

      const stops = [observeSize(element, measure)];
      // Its own place hangs on its parent, and that of the parent on everything around it.
      for (let box = parent; box; box = box.parentElement) {
        stops.push(observeSize(box, box === parent ? measure : look));
      }
      // Scroll events don't bubble, but on their way down they pass here, whichever box scrolls.
      const roots = new Set([element.getRootNode(), element.ownerDocument]);
      for (const root of roots)
        root.addEventListener("scroll", scrolled, { capture: true, passive: true });
      measure();

      return () => {
        for (const stop of stops) stop();
        for (const root of roots) root.removeEventListener("scroll", scrolled, { capture: true });
        setStuck(false);
      };
    },
    [edge],
  );
  useAttach(ref, attach);

  return stuck;
}

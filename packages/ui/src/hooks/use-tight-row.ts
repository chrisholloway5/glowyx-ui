"use client";

import type { RefObject } from "react";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

const px = (value: string) => Number.parseFloat(value) || 0;

/**
 * For a row of `useOverflowItems` in which some items get narrower instead of leaving. Those then take
 * all the room, so a hidden item that is narrower than the "more" button would seem to fit in the
 * button's place, come back, and have to leave again without an end. This tells how wide the hidden
 * items have to be against that: put `min-w-(--glowyx-tight-row-hold)` on them while the others are
 * the only ones left. It is 0 as soon as the row has room to spare.
 *
 * Call it before `useOverflowItems`, which measures them. `moreSlot` is the button's `data-slot`.
 */
export function useTightRow(row: RefObject<HTMLElement | null>, moreSlot: string): void {
  // After every render, as the button's words and so its width change with the number of items.
  useIsomorphicLayoutEffect(() => {
    const box = row.current;
    if (!box) return;
    const more = [...box.children].find((cell) => (cell as HTMLElement).dataset.slot === moreSlot);
    if (!more) return;
    const hold = () => {
      const style = getComputedStyle(box);
      const gap = px(style.columnGap);
      let used = -gap;
      for (const cell of box.children) {
        if (!cell.hasAttribute("inert")) used += px(getComputedStyle(cell).width) + gap;
      }
      const edges = [
        style.paddingLeft,
        style.paddingRight,
        style.borderLeftWidth,
        style.borderRightWidth,
      ].reduce((sum, edge) => sum + px(edge), 0);
      const room = px(style.width) - (style.boxSizing === "border-box" ? edges : 0);
      // Half a pixel for how browsers round.
      const least = used >= room - 0.5 ? px(getComputedStyle(more).width) + 1 : 0;
      box.style.setProperty("--glowyx-tight-row-hold", `${least}px`);
    };
    hold();
    if (typeof ResizeObserver === "undefined") return;
    const sizes = new ResizeObserver(hold);
    sizes.observe(box);
    return () => sizes.disconnect();
  });
}

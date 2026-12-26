import type { Edge } from "./edge-inset.js";

/**
 * For a bar that sticks to an edge and tells the page its room with useEdgeInset. The page's
 * scroll-padding keeps clear of the bar what is under it. What is in the bar would count as covered
 * too, and the page would jump each time somebody goes into the bar with the keys: this takes the room
 * off it again. Not in a list that scrolls within the bar, where it could keep the focus out of view.
 */
export const barFocus: Record<Edge, string> = {
  top: "**:scroll-mt-[calc(-1rem-var(--glowyx-inset-top,0px))] [&_:is([class*=overflow-y-],[class*=overflow-auto])_*]:scroll-mt-0",
  bottom:
    "**:scroll-mb-[calc(-1rem-var(--glowyx-inset-bottom,0px))] [&_:is([class*=overflow-y-],[class*=overflow-auto])_*]:scroll-mb-0",
};

/*
 * For a bar that sticks to an edge and tells the page its room with useEdgeInset. The page's
 * scroll-padding keeps clear of the bar what is under it. What is in the bar would count as covered
 * too, and the page would jump each time somebody goes into the bar with the keys: this takes the room
 * off it again. Not in a list that scrolls within the bar, where it could keep the focus out of view.
 */

/** For a bar at the top. */
export const barFocusTop =
  "**:scroll-mt-[calc(-1.75rem-var(--glowyx-inset-top,0px))] [&_[class*=overflow-y-]_*]:scroll-mt-0";

/** For a bar at the bottom. */
export const barFocusBottom =
  "**:scroll-mb-[calc(-1.75rem-var(--glowyx-inset-bottom,0px))] [&_[class*=overflow-y-]_*]:scroll-mb-0";

import type { CSSProperties } from "react";

/** An edge of the screen that bars are fixed to. */
export type Edge = "top" | "bottom";

/**
 * The style of something that is fixed near an edge and only wants to stay clear of the bars there,
 * such as a chat button. Its margin is the gap. The larger of the two: a bar at the edge already
 * covers the strip that a phone keeps for itself. At the bottom also clear of a bar that sticks there
 * for a while, see `coverEdge`.
 */
export function edgeInsetStyle(edge: Edge): CSSProperties {
  const covered = edge === "bottom" ? " var(--glowyx-covered-bottom, 0px)," : "";
  return {
    [edge]: `max(var(--glowyx-inset-${edge}, 0px),${covered} env(safe-area-inset-${edge}, 0px))`,
  };
}

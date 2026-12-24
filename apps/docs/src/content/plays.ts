import type { Item } from "./item.ts";

/**
 * Whether a piece moves without being touched, for as long as it is there or once when it comes. Only
 * then does it show more than its picture when somebody points at it in a list.
 */
export const plays = (item: Item): boolean =>
  item.kind === "effect" && item.props.some(({ rows }) => "paused" in rows || "replay" in rows);

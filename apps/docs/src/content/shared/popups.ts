import type { PropRow } from "../types.ts";

/** The rows that everything which opens beside something, or into a Portal, has in its props table. */

/** The Portal's `container` prop, for the part that renders `what` into it. */
export const containerRow = (what: string): PropRow => ({
  type: "HTMLElement | ShadowRoot | RefObject<HTMLElement | ShadowRoot | null> | null",
  default: "document.body",
  description: `The element ${what} is rendered into. The CSS variables that hold there are the ones it reads, not those set around what opens it.`,
});

/** The Positioner's `side`, for the popup `popup` that opens beside `anchor`. */
export const sideRow = (popup: string, anchor: string, defaultSide = '"bottom"'): PropRow => ({
  type: '"top" | "bottom" | "left" | "right" | "inline-start" | "inline-end"',
  default: defaultSide,
  description: `Which side of ${anchor} ${popup} opens on. "inline-end" is the right, or the left in a right-to-left page with DirectionProvider, and "inline-start" the other side.`,
});

/** The Positioner's `sideOffset`. */
export const sideOffsetRow = (popup: string, anchor: string): PropRow => ({
  type: "number",
  default: "4",
  description: `The gap between ${anchor} and ${popup}, in pixels.`,
});

/** The Positioner's `align`. */
export const alignRow = (popup: string, anchor: string, defaultAlign = '"center"'): PropRow => ({
  type: '"start" | "center" | "end"',
  default: defaultAlign,
  description: `How ${popup} lines up with ${anchor} along that side.`,
});

/** The Positioner's `alignOffset`. */
export const alignOffsetRow = (popup: string): PropRow => ({
  type: "number",
  default: "0",
  description: `How far ${popup} moves from that alignment, in pixels.`,
});

/** The Positioner's `collisionPadding`. */
export const collisionPaddingRow = (popup: string): PropRow => ({
  type: "Padding",
  default: "5",
  description: `How close ${popup} may come to the edge of the screen before it moves, in pixels.`,
});

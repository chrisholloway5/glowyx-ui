import type { Key } from "../item.ts";
import type { PropRow } from "../types.ts";

/** What the pages of the matrices of pairs say in the same words. */

/** The keys of a matrix whose cells are one stop. */
export const matrixKeyboard = (cell: "pair" | "link", start: string, pages: string) =>
  [
    { keys: "Tab", action: `Moves to the plot, at ${start}, or at the one you left.` },
    { keys: "Arrow keys", action: "Move by one cell, as it looks. They stop at the edge." },
    { keys: "Home or End", action: "Moves to the first or the last cell of the row." },
    { keys: "Ctrl + Home or Ctrl + End", action: "Moves to the first or the last cell of all." },
    { keys: "Page Up or Page Down", action: pages },
    {
      keys: "Enter or Space",
      action: `Picks the ${cell}, in a chart whose ${cell}s can be picked.`,
    },
    { keys: "Escape", action: "Hides the tooltip." },
  ] satisfies Key[];

export const matrixRows = {
  legend: {
    type: "boolean",
    default: "true",
    description: "Whether the colours are explained below.",
  },
  actionText: {
    type: "(name, picked) => string",
    default: '"Select {name}", "Deselect {name}"',
    description: "The button below a chart whose cells can be picked.",
  },
} satisfies Record<string, PropRow>;

export const matrixMotion =
  "Nothing moves by itself. The tooltip and the outline follow the pointer and the keys at once.";

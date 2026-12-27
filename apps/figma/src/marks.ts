/**
 * How the plugin knows its own work again. Everything it makes carries a mark with the name that the
 * library gives it, so a second run finds it, whatever it is called in Figma by then and wherever it
 * was moved. The marks are shared plugin data: private data is tied to the plugin's id, and a kit that
 * was made with one id could never be updated with another.
 */
import type { Marked } from "./api.ts";

const SPACE = "glowyx_ui";

/** What something is: "variable:primary", "set:button/dark". A copy that somebody made of it says the same. */
export const markOf = (one: Marked): string => one.getSharedPluginData(SPACE, "is");
export function mark(one: Marked, is: string): void {
  one.setSharedPluginData(SPACE, "is", is);
  one.setSharedPluginData(SPACE, "id", one.id);
}
const isCopy = (one: Marked): boolean => one.getSharedPluginData(SPACE, "id") !== one.id;

/** A print of what was drawn, so what hasn't changed isn't drawn again. */
export const printOf = (one: Marked): string => one.getSharedPluginData(SPACE, "print");
export const setPrint = (one: Marked, print: string): void =>
  one.setSharedPluginData(SPACE, "print", print);

/** Takes note of one of ours by its mark. Of several that say the same, all but one are copies. */
export function note<T extends Marked>(found: Map<string, T>, one: T): void {
  const is = markOf(one);
  if (is === "") return;
  const other = found.get(is);
  if (!other || (isCopy(other) && !isCopy(one))) found.set(is, one);
}

export function byMark<T extends Marked>(all: readonly T[]): Map<string, T> {
  const found = new Map<string, T>();
  for (const one of all) note(found, one);
  return found;
}

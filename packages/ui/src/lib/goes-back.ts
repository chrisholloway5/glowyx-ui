/*
 * For what is moved with a slider that people don't see, such as the marks of a chart. Safari goes back a
 * page with Backspace from an `<input type="range">`, and nobody who reads a chart means that. Kept free of
 * "use client" so any module can import it.
 */

interface BackKey {
  key: string;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  target: EventTarget;
}

/** Whether the browser may go back a page with this key: a bare Backspace on a slider. */
export function goesBack({ key, altKey, ctrlKey, metaKey, target }: BackKey): boolean {
  if (key !== "Backspace" || altKey || ctrlKey || metaKey) return false;
  return (target as Element).matches("input[type=range]");
}

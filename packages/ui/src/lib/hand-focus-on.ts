/**
 * What becomes of the focus when the box that holds it goes. Kept free of "use client" so any module
 * can import it, but it needs a page: call it just before the box is taken away.
 */
import { tabbableIn } from "./tabbable.js";

/**
 * Hands the focus on when the box that holds it goes, as after a press on a button that ends it. Left
 * alone it would fall to the page, and the next Tab would start at the top. It goes to what follows the
 * box, else to what is before it, and stays within a dialog. Where the page has moved the focus itself
 * it is left there.
 *
 * ```ts
 * useLayoutEffect(() => () => handFocusOn(box), [box]);
 * ```
 */
export function handFocusOn(box: HTMLElement): void {
  const page = box.ownerDocument;
  const active = page.activeElement;
  // Only a focus that shows, as the keyboard's does: after a tap it could open a phone's keyboard.
  if (!active || !box.contains(active) || !active.matches(":focus-visible")) return;
  const scope = box.closest("dialog,[role=dialog],[role=alertdialog]") ?? page.body;
  const others = tabbableIn(scope).filter((element) => !box.contains(element));
  const isAfter = (element: HTMLElement) =>
    Boolean(box.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING);
  const next = [
    ...others.filter(isAfter),
    ...others.filter((element) => !isAfter(element)).reverse(),
  ];
  // What else goes in the same moment is known only after it.
  queueMicrotask(() => {
    if (page.activeElement !== page.body) return;
    next.find((element) => element.isConnected)?.focus();
  });
}

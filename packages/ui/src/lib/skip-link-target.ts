/**
 * Moves the focus to a part of the page that takes none by itself, such as `main`.
 * Kept free of "use client" so any module can import it.
 */

/** The elements that `focusTarget` has changed, until the focus leaves them. */
const held = new WeakSet<Element>();

const hasFocus = (element: Element) =>
  (element.getRootNode() as Document | ShadowRoot).activeElement === element;

/**
 * Focuses `target` without scrolling to it, and says whether that worked. What takes no focus gets
 * tabindex -1 for as long as it holds the focus. A tabindex left behind would do harm: each click on
 * a page's text would then focus all of `main`. Nothing that Tab passes over shows an outline, or
 * there would be one round the whole page.
 */
export function focusTarget(target: HTMLElement): boolean {
  if (held.has(target) && hasFocus(target)) return true;

  target.focus({ preventScroll: true });
  const lacksTabIndex = !hasFocus(target);
  if (lacksTabIndex) {
    // With a tabindex and still without the focus, it is hidden or disabled.
    if (target.hasAttribute("tabindex")) return false;
    target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
    if (!hasFocus(target)) {
      target.removeAttribute("tabindex");
      return false;
    }
  }
  // A field or a link is a stop of its own, and shows its focus as always.
  if (target.tabIndex >= 0) return true;

  // Only the style: setting all of the outline would lose a colour of the element's own.
  const { outlineStyle } = target.style;
  target.style.outlineStyle = "none";
  held.add(target);
  const release = () => {
    // The whole window lost the focus. The element has it again when the window does.
    if (hasFocus(target)) return;
    target.removeEventListener("blur", release);
    held.delete(target);
    if (lacksTabIndex) target.removeAttribute("tabindex");
    target.style.outlineStyle = outlineStyle;
    if (!target.getAttribute("style")) target.removeAttribute("style");
  };
  target.addEventListener("blur", release);
  return true;
}

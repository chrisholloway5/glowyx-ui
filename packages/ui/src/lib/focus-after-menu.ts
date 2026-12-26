/**
 * Where the focus is when a menu or another popup closes. Kept free of "use client" so any module can
 * import it.
 */

/**
 * Whether it has gone on by itself, such as into a dialog that an entry opened, or a field that was
 * pressed. The popup leaves it there then. Base UI does so too, but not once `finalFocus` is a function.
 * `popup` is a selector of what closes.
 */
export function hasFocusGoneOn(popup = "[role=menu]"): boolean {
  let element = document.activeElement;
  if (element === null || element === document.body) return false;
  // `closest` ends at a shadow root, and one may be around the popup or, as a player's, within it.
  while (!element.closest(popup)) {
    const inner: Element | null | undefined = element.shadowRoot?.activeElement;
    if (!inner) return true;
    element = inner;
  }
  return false;
}

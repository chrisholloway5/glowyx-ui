/**
 * Where the focus is when a menu closes. Kept free of "use client" so any module can import it.
 */

/** Whether it has gone on by itself, such as into a dialog that an entry opened. The menu leaves it there then. */
export function hasFocusGoneOn(): boolean {
  let element = document.activeElement;
  while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
  return element !== null && element !== document.body && !element.closest("[role=menu]");
}

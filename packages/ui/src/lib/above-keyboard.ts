/** With less than this gone, in px, it is a browser's toolbar and not a keyboard. */
const TOOLBAR = 60;

/**
 * Keeps a fixed box in the part of the screen that a phone's keyboard leaves free. Phones lay the
 * keyboard over the page, and what is fixed to its bottom edge is then behind it. Writes how much is
 * gone to `--glowyx-keyboard-above` and `--glowyx-keyboard-below` on the box, in px. Returns the
 * function that ends it.
 */
export function keepAboveKeyboard(box: HTMLElement): () => void {
  const page = box.ownerDocument.defaultView;
  const view = page?.visualViewport;
  if (!page || !view) return () => {};
  const look = () => {
    // Somebody who zooms in sees less of the page too, and wants to move about in it.
    const open = view.scale <= 1.01 && page.innerHeight - view.height > TOOLBAR;
    const above = open ? Math.max(0, view.offsetTop) : 0;
    const below = open ? Math.max(0, page.innerHeight - view.height - above) : 0;
    box.style.setProperty("--glowyx-keyboard-above", `${Math.round(above)}px`);
    box.style.setProperty("--glowyx-keyboard-below", `${Math.round(below)}px`);
  };
  look();
  view.addEventListener("resize", look);
  view.addEventListener("scroll", look);
  return () => {
    view.removeEventListener("resize", look);
    view.removeEventListener("scroll", look);
  };
}

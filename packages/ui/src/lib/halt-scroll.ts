/**
 * Ends the glide of a box, or of the page, where it is now. Firefox takes a call to the place where the box
 * already is for nothing and glides on, so it goes a pixel aside first. Nobody sees that: it is back before
 * the next frame.
 */
export function haltScroll(box: Element): void {
  const { scrollTop } = box;
  box.scrollTo({ top: scrollTop > 0 ? scrollTop - 1 : scrollTop + 1, behavior: "instant" });
  box.scrollTo({ top: scrollTop, behavior: "instant" });
}

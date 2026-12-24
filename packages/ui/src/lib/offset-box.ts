/** A box in pixels, from the top left corner of the element it was measured in. */
export interface OffsetBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Where an element lies in `root`, which has to be positioned, from inside its border: the place for
 * something absolute in `root`. It leaves transforms out, so an element that tilts or a page that is
 * drawn smaller changes nothing, and counts boxes in between that are scrolled. `null` when the
 * element isn't in `root` or isn't shown.
 */
export function offsetBox(element: HTMLElement, root: HTMLElement): OffsetBox | null {
  const { offsetWidth: width, offsetHeight: height } = element;
  if (!root.contains(element) || (!width && !height)) return null;
  let x = 0;
  let y = 0;
  for (let at: HTMLElement | null = element; at && at !== root; ) {
    x += at.offsetLeft;
    y += at.offsetTop;
    at = at.offsetParent as HTMLElement | null;
    if (at && at !== root) {
      x += at.clientLeft;
      y += at.clientTop;
    }
  }
  for (let at = element.parentElement; at && at !== root; at = at.parentElement) {
    x -= at.scrollLeft;
    y -= at.scrollTop;
  }
  return { x, y, width, height };
}

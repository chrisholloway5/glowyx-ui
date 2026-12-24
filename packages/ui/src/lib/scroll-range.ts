/**
 * A moment on an element's way through the view.
 *
 * - `"enter"`: its first edge touches the far edge of the view.
 * - `"center"`: its middle and the middle of the view meet.
 * - `"leave"`: its last edge passes the near edge of the view.
 * - a number: a share of the whole way, from `0` for `"enter"` to `1` for `"leave"`.
 */
export type ScrollEdge = "enter" | "center" | "leave" | number;

/** Where something begins and how long it is, along the axis that scrolls, in px. */
export interface Stretch {
  start: number;
  size: number;
}

type Axis = "x" | "y";

const shares = { enter: 0, center: 0.5, leave: 1 };

const shareOf = (edge: ScrollEdge) => (typeof edge === "number" ? edge : shares[edge]);

/**
 * How far `box` is on its way through `view`, from 0 at `from` to 1 at `to`, and never beyond either.
 * Both are measured along the same axis from the same point. When `to` doesn't come after `from`, it
 * is 0 before `from` and 1 after it.
 */
export function rangeProgress(
  box: Stretch,
  view: Stretch,
  from: ScrollEdge,
  to: ScrollEdge,
): number {
  const way = view.size + box.size;
  const gone = view.start + view.size - box.start;
  // Without a size of either there is no way to go, only a before and an after.
  const at = way > 0 ? gone / way : Number(gone >= 0);
  const first = shareOf(from);
  const last = shareOf(to);
  if (last <= first) return at < first ? 0 : 1;
  return Math.min(1, Math.max(0, (at - first) / (last - first)));
}

/** Whether there is more in it than fits. A pixel is what browsers lose by rounding. */
const overflows = (element: Element, axis: Axis) =>
  axis === "y"
    ? element.scrollHeight > element.clientHeight + 1
    : element.scrollWidth > element.clientWidth + 1;

const overflowOf = (style: CSSStyleDeclaration, axis: Axis) =>
  axis === "y" ? style.overflowY : style.overflowX;

/** The element that stands for the page when it scrolls. */
export function pageOf(element: Element): Element {
  const { scrollingElement, documentElement } = element.ownerDocument;
  return scrollingElement ?? documentElement;
}

/** The next element outwards, also out of a slot and out of a shadow root. */
function around(element: Element): Element | null {
  const root = element.getRootNode();
  return (
    element.assignedSlot ?? element.parentElement ?? (root as Partial<ShadowRoot>).host ?? null
  );
}

/**
 * The nearest ancestor that people can scroll along `axis`, or `null` for the page. What only hides
 * what doesn't fit is passed by.
 *
 * A box that could scroll but has nothing to scroll yet is taken only when nothing around it scrolls
 * either. CSS makes `overflow-y` of `overflow-x: auto` and `overflow-x: hidden` too, so such a box is
 * mostly one that never scrolls this way. Ask again when sizes change.
 */
export function findScroller(element: Element, axis: Axis): Element | null {
  const { body, documentElement } = element.ownerDocument;
  let waiting: Element | null = null;
  for (let box = around(element); box; box = around(box)) {
    if (box === documentElement) break;
    const overflow = overflowOf(getComputedStyle(box), axis);
    if (overflow !== "auto" && overflow !== "scroll") continue;
    // The body's overflow is the page's, unless the html element has one too.
    if (box === body) {
      const own = overflowOf(getComputedStyle(documentElement), axis) !== "visible";
      if (own && overflows(box, axis)) return box;
      continue;
    }
    // Nobody gets "scroll" by accident.
    if (overflow === "scroll" || overflows(box, axis)) return box;
    waiting ??= box;
  }
  return waiting && !overflows(pageOf(element), axis) ? waiting : null;
}

/** What the transforms of an element and of those around it have made of one of its pixels. */
function scaleOf(element: Element, { width, height }: DOMRect): { x: number; y: number } {
  const { offsetWidth, offsetHeight } = element as HTMLElement;
  // The offsets are whole numbers: less than a pixel says nothing.
  const share = (drawn: number, laidOut: number) =>
    drawn > 0 && laidOut > 0 && Math.abs(drawn - laidOut) >= 1 ? drawn / laidOut : 1;
  return { x: share(width, offsetWidth), y: share(height, offsetHeight) };
}

/**
 * The element's box without its own transform, or what moves along with the scrolling would move the
 * numbers that move it.
 */
function boxOf(element: Element): Pick<DOMRect, "left" | "top" | "width" | "height"> {
  const rect = element.getBoundingClientRect();
  const { transform, translate, scale: own, rotate } = getComputedStyle(element);
  if ([transform, translate, own, rotate].every((value) => !value || value === "none")) {
    return rect;
  }
  const { offsetParent, offsetLeft, offsetTop, offsetWidth, offsetHeight } = element as HTMLElement;
  const parent = element.parentElement;
  // Nothing of the kind on an SVG shape, and nothing to count from when it is fixed.
  if (!offsetParent || !parent) return rect;

  const { body, documentElement } = element.ownerDocument;
  if (parent === body) {
    const still = getComputedStyle(body).position === "static";
    const from = (still ? documentElement : body).getBoundingClientRect();
    return {
      left: from.left + (still ? 0 : body.clientLeft) + offsetLeft,
      top: from.top + (still ? 0 : body.clientTop) + offsetTop,
      width: offsetWidth,
      height: offsetHeight,
    };
  }
  const from = parent.getBoundingClientRect();
  const scale = scaleOf(parent, from);
  const placed = (left: number, top: number) => ({
    left: from.left + left * scale.x,
    top: from.top + top * scale.y,
    width: offsetWidth * scale.x,
    height: offsetHeight * scale.y,
  });
  if (offsetParent === parent) {
    return placed(
      parent.clientLeft - parent.scrollLeft + offsetLeft,
      parent.clientTop - parent.scrollTop + offsetTop,
    );
  }
  if (offsetParent !== parent.offsetParent) return rect;
  return placed(
    offsetLeft - parent.offsetLeft - parent.scrollLeft,
    offsetTop - parent.offsetTop - parent.scrollTop,
  );
}

/**
 * Where an element and its view stand along `axis`, for `rangeProgress`, and how far the scroller is
 * from its start. `scroller` is what `findScroller` says. From right to left everything is counted
 * from the right, so that the numbers are the same as from left to right. In a box that is drawn
 * smaller, such as a dialog that is still growing, they are those of its full size. `null` when the
 * element isn't drawn.
 */
export function placeInView(
  element: Element,
  scroller: Element | null,
  axis: Axis,
): { box: Stretch; view: Stretch; offset: number } | null {
  if (element.getClientRects().length === 0) return null;
  const box = boxOf(element);
  const from = scroller ?? pageOf(element);
  // The page's view begins at 0, wherever the html element has been scrolled to.
  const frame = scroller?.getBoundingClientRect() ?? new DOMRect();
  const scale = scroller ? scaleOf(scroller, frame) : { x: 1, y: 1 };
  const edge = scroller ? { left: scroller.clientLeft, top: scroller.clientTop } : frame;
  // Beyond the start of the page iOS counts on, until it springs back.
  const held = (offset: number) => (scroller ? offset : Math.max(0, offset));

  if (axis === "y") {
    return {
      box: { start: box.top / scale.y, size: box.height / scale.y },
      view: { start: frame.top / scale.y + edge.top, size: from.clientHeight },
      offset: held(from.scrollTop),
    };
  }
  const start = frame.left / scale.x + edge.left;
  const left = box.left / scale.x;
  const width = box.width / scale.x;
  const size = from.clientWidth;
  if (getComputedStyle(from).direction !== "rtl") {
    return {
      box: { start: left, size: width },
      view: { start, size },
      offset: held(from.scrollLeft),
    };
  }
  return {
    box: { start: -left - width, size: width },
    view: { start: -start - size, size },
    // Counted down from 0 there. Not a minus sign alone, which would make -0 of 0.
    offset: held(0 - from.scrollLeft),
  };
}

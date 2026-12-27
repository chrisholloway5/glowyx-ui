/**
 * What somebody has marked on a page, as words. Kept free of "use client" so any module can import it,
 * but it needs a page: call it when something is marked.
 */

/** What somebody has marked in an area, within one of its messages. */
export interface MarkedText {
  /** The words, without citation numbers and without what can't be seen. */
  text: string;
  /** Where they stand. It is a range of its own, which stays when the selection goes. */
  range: Range;
  /** The `data-message-id` of the message they stand in, or `null`. */
  messageId: string | null;
}

const message = "[data-slot=message],[data-message-id]";
const field = "input,textarea,select,[contenteditable]:not([contenteditable=false])";
/** Stands between the words, and is no part of them. */
const aside =
  "[data-slot^=citation],[data-footnote-ref],button,select,textarea,script,style,template,svg";

const elementOf = (node: Node | null): Element | null =>
  node?.nodeType === 1 ? (node as Element) : (node?.parentElement ?? null);

/** Nobody can see it, or it says itself that it isn't to be copied. */
function isLeftOut(element: Element, style: CSSStyleDeclaration): boolean {
  const select = style.userSelect || style.webkitUserSelect;
  return (
    element.matches(aside) ||
    // A number that leads to a note, but not the 2 of m².
    (element.tagName === "SUP" && element.querySelector("a") !== null) ||
    style.display === "none" ||
    style.visibility === "hidden" ||
    select === "none" ||
    // Words for screen readers alone.
    (style.position === "absolute" && Number.parseFloat(style.width) <= 1)
  );
}

/**
 * The words of a range as one would write them down: a line for each block and an empty one between
 * paragraphs. The browser's own text of it has the citation numbers in it, and lacks the breaks.
 */
export function textOfRange(range: Range): string {
  let text = "";
  /** The line breaks that are due before the next word. */
  let breaks = 0;
  const end = (lines: number) => {
    breaks = Math.max(breaks, lines);
  };

  const visit = (node: Node, isKept: boolean) => {
    if (!range.intersectsNode(node)) return;
    if (node.nodeType === 3) {
      const { data } = node as Text;
      let words = data.slice(
        node === range.startContainer ? range.startOffset : 0,
        node === range.endContainer ? range.endOffset : undefined,
      );
      if (!isKept) words = words.replace(/[ \t\r\n\f]+/g, " ");
      if (!isKept && (breaks > 0 || /(^|\s)$/.test(text))) words = words.trimStart();
      if (!words) return;
      if (text && breaks > 0) text = text.trimEnd() + "\n".repeat(breaks);
      breaks = 0;
      text += words;
      return;
    }
    if (node.nodeType !== 1) return;
    const element = node as Element;
    if (element.tagName === "BR") {
      text = `${text.trimEnd()}\n`;
      return;
    }
    const style = getComputedStyle(element);
    if (isLeftOut(element, style)) return;
    const { display, whiteSpace } = style;
    const isCell = display === "table-cell";
    const lines =
      isCell || /^(inline|contents|ruby|$)/.test(display) ? 0 : element.tagName === "P" ? 2 : 1;
    end(lines);
    for (const child of element.childNodes) visit(child, /pre|break-spaces/.test(whiteSpace));
    if (isCell) text += " ";
    end(lines);
  };

  const root = range.commonAncestorContainer;
  const around = elementOf(root);
  const isKept = around !== null && /pre|break-spaces/.test(getComputedStyle(around).whiteSpace);
  if (root.nodeType === 3) visit(root, isKept);
  else for (const child of root.childNodes) visit(child, isKept);
  return text.trim();
}

/** The part of a range that lies in an element. */
export function partIn(range: Range, element: Element): Range | null {
  if (!range.intersectsNode(element)) return null;
  const all = element.ownerDocument.createRange();
  all.selectNodeContents(element);
  const part = range.cloneRange();
  if (part.compareBoundaryPoints(Range.START_TO_START, all) < 0) {
    part.setStart(all.startContainer, all.startOffset);
  }
  if (part.compareBoundaryPoints(Range.END_TO_END, all) > 0) {
    part.setEnd(all.endContainer, all.endOffset);
  }
  return part;
}

/**
 * What a selection has of an area: the words of the message in which it began, else of the one in which
 * it ends, or of the area where there are no messages. `null` for what somebody types into, for fewer
 * than `minLength` characters, and for what lies elsewhere.
 */
export function markedIn(
  area: Element,
  selection: Selection | null,
  minLength = 1,
): MarkedText | null {
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
  const whole = selection.getRangeAt(0);
  if (elementOf(whole.commonAncestorContainer)?.closest(field)) return null;

  const messageOf = (node: Node | null) => {
    const found = elementOf(node)?.closest(message);
    return found && area.contains(found) ? found : null;
  };
  let places: (Element | null)[] = [
    messageOf(selection.anchorNode),
    messageOf(selection.focusNode),
  ].filter((place) => place !== null);
  if (places.length === 0) {
    const reached = [...area.querySelectorAll(message)].filter((one) => whole.intersectsNode(one));
    // Between several nobody can tell which one is meant.
    if (reached.length > 1) return null;
    places = [reached[0] ?? area];
  }
  for (const place of new Set(places)) {
    const range = place && partIn(whole, place);
    if (!place || !range || range.collapsed) continue;
    const text = textOfRange(range);
    if (text.length < minLength) continue;
    return { text, range, messageId: place.getAttribute("data-message-id") };
  }
  return null;
}

interface Edges {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** What shows of an element: the window, less what the boxes around it cut off. */
function viewOf(element: Element): Edges {
  const { documentElement, body } = element.ownerDocument;
  const view = {
    left: 0,
    top: 0,
    right: documentElement.clientWidth,
    bottom: documentElement.clientHeight,
  };
  for (let box: Element | null = element; box; box = box.parentElement) {
    // What these two cut off is the window's.
    if (box === body || box === documentElement) break;
    const { overflowX, overflowY } = getComputedStyle(box);
    if (/^(visible|)$/.test(overflowX) && /^(visible|)$/.test(overflowY)) continue;
    const edges = box.getBoundingClientRect();
    view.left = Math.max(view.left, edges.left);
    view.top = Math.max(view.top, edges.top);
    view.right = Math.min(view.right, edges.right);
    view.bottom = Math.min(view.bottom, edges.bottom);
  }
  return view;
}

/** How far a bar stays from the edges of what shows, in px. */
const EDGE = 4;

export interface MarkedPlace {
  /** The bar's corner at the top left, in px from that of the window. */
  x: number;
  y: number;
  side: "top" | "bottom";
  /** The widest it can be. */
  room: number;
}

/**
 * Where a bar goes that belongs to marked words: above the first line that shows or below the last one,
 * on the other side where there is no room, and never on the words, unless they fill all there is.
 * `null` while none of them shows.
 */
export function placeByMarked(
  range: Range,
  area: Element,
  bar: { width: number; height: number },
  side: "top" | "bottom",
  gap: number,
): MarkedPlace | null {
  const view = viewOf(area);
  const seen = viewOf(elementOf(range.startContainer) ?? area);
  const lines = [...range.getClientRects()].filter(
    ({ left, top, right, bottom, width, height }) =>
      width > 0 &&
      height > 0 &&
      bottom > Math.max(view.top, seen.top) &&
      top < Math.min(view.bottom, seen.bottom) &&
      right > Math.max(view.left, seen.left) &&
      left < Math.min(view.right, seen.right),
  );
  const [any] = lines;
  if (!any) return null;
  const first = lines.reduce((best, line) => (line.top < best.top ? line : best), any);
  const last = lines.reduce((best, line) => (line.bottom > best.bottom ? line : best), any);

  const spots = { top: first.top - gap - bar.height, bottom: last.bottom + gap };
  const lowest = view.bottom - EDGE - bar.height;
  const fits = { top: spots.top >= view.top + EDGE, bottom: spots.bottom <= lowest };
  const other = side === "top" ? "bottom" : "top";
  const to = fits[side] || !fits[other] ? side : other;
  const line = to === "top" ? first : last;
  const middle = (Math.max(line.left, seen.left) + Math.min(line.right, seen.right)) / 2;
  const within = (value: number, from: number, till: number) =>
    Math.round(Math.max(from, Math.min(value, till)));
  return {
    x: within(middle - bar.width / 2, view.left + EDGE, view.right - EDGE - bar.width),
    y: within(spots[to], view.top + EDGE, lowest),
    side: to,
    room: view.right - view.left - 2 * EDGE,
  };
}

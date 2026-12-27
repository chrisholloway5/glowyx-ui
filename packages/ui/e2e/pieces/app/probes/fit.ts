import { frames, settle } from "./calm.ts";
import { describe, few } from "./describe.ts";
import { movement } from "./motion.ts";
import { clear, shows } from "./sight.ts";

/** Written in no colour, under something that draws it: there to be found, copied and read out. */
function unseen(el: Element): boolean {
  if (!clear(getComputedStyle(el).color)) return false;
  // Such letters may also be cut out of a gradient behind them.
  for (let up: Element | null = el; up; up = up.parentElement)
    if (getComputedStyle(up).backgroundClip.includes("text")) return false;
  return true;
}

/** A space, and a mark without a width. At either end of a text they draw nothing that could be cut off. */
const blank = /[\s\u200b-\u200f\u2060]/;

/** Round what a text draws, from its first letter to its last. */
function inkOf(node: Node): Range {
  const text = node.textContent ?? "";
  let [from, to] = [0, text.length];
  while (from < to && blank.test(text.charAt(from))) from++;
  while (to > from && blank.test(text.charAt(to - 1))) to--;
  const range = document.createRange();
  range.setStart(node, from);
  range.setEnd(node, to);
  return range;
}

/** Whether the letters run from top to bottom, and the lines stand side by side. */
const runsDown = (el: Element) => getComputedStyle(el).writingMode !== "horizontal-tb";

/** A line without the room between letters that also follows its last one. */
function trimmed({ x, y, width, height }: DOMRect, el: Element): DOMRect {
  const { direction, letterSpacing } = getComputedStyle(el);
  const room = direction === "ltr" ? Math.max(0, Number.parseFloat(letterSpacing) || 0) : 0;
  return runsDown(el)
    ? new DOMRect(x, y, width, Math.max(0, height - room))
    : new DOMRect(x, y, Math.max(0, width - room), height);
}

interface Shown {
  node: Node;
  parent: Element;
  boxes: DOMRect[];
}

/** Every text the page shows, with its boxes. */
function texts(): Shown[] {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const found: Shown[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (!node.textContent?.trim() || !parent || parent.closest("script, style, option")) continue;
    if (!shows(parent) || unseen(parent)) continue;
    const boxes = Array.from(inkOf(node).getClientRects(), (line) => trimmed(line, parent)).filter(
      (box) => box.width > 1 && box.height > 1,
    );
    if (boxes.length > 0) found.push({ node, parent, boxes });
  }
  return found;
}

/** Round all of these. */
function round(boxes: readonly DOMRect[]): DOMRect {
  const [x, y] = [Math.min(...boxes.map(({ x }) => x)), Math.min(...boxes.map(({ y }) => y))];
  const right = Math.max(...boxes.map(({ right }) => right));
  const bottom = Math.max(...boxes.map(({ bottom }) => bottom));
  return new DOMRect(x, y, right - x, bottom - y);
}

/** Whether a transform puts a box where it is. What only lifts under the mouse has none until then. */
function moved(el: Element): boolean {
  const { transform, translate } = getComputedStyle(el);
  return transform !== "none" || translate !== "none";
}

const runsOn = (el: Element) =>
  el
    .getAnimations()
    .some(
      (animation) =>
        animation.effect?.getComputedTiming().endTime === Infinity &&
        movement(animation).length > 0,
    );

const picture = "img, svg, canvas, video";

/** Whether a text or a picture can be seen in full inside a box. */
function within(el: Element, clip: DOMRect): boolean {
  const range = document.createRange();
  range.selectNodeContents(el);
  const box = (el.matches(picture) ? el : range).getBoundingClientRect();
  return (
    (Boolean(el.textContent?.trim()) || el.matches(`${picture}, :has(${picture})`)) &&
    box.width > 1 &&
    box.left >= clip.left - 1 &&
    box.right <= clip.right + 1 &&
    box.top >= clip.top - 1 &&
    box.bottom <= clip.bottom + 1
  );
}

/** Whether a button says that it unfolds this box, and that nobody has pressed it yet. */
const folded = (box: Element) =>
  box.id !== "" &&
  document.querySelector(`[aria-expanded=false][aria-controls~="${CSS.escape(box.id)}"]`) !== null;

/** Whether people move what is in this box about, as in a map: it takes the focus, for the arrow keys. */
const map = (box: Element, text: Element) => {
  if (box.getAttribute("tabindex") !== "0") return false;
  for (let el: Element | null = text; el && el !== box; el = el.parentElement)
    if (moved(el)) return true;
  return false;
};

/**
 * Whether it is the end of a longer text that fades out at the foot of its box, right above a link to all of it, as
 * the first lines of a letter do. That is an ellipsis for several paragraphs. Without the link nobody could go on
 * reading, and a side that cuts it off cuts words in two.
 */
function fades(text: Element, by: Element, box: DOMRect): boolean {
  const clip = by.getBoundingClientRect();
  if (box.left < clip.left - 1 || box.right > clip.right + 1 || box.top < clip.top - 1)
    return false;
  const next = by.nextElementSibling;
  if (!next || !(next.matches("a[href]") || next.querySelector("a[href]")) || !shows(next))
    return false;
  for (let el: Element | null = text; el; el = el === by ? null : el.parentElement) {
    // "to bottom" is what a gradient does without a word, so a browser leaves it out.
    const { maskImage } = getComputedStyle(el);
    const last = maskImage.match(/rgba?\([^)]*\)/g)?.at(-1);
    if (/^linear-gradient\((?!to |-?[\d.]+deg)/.test(maskImage) && last && clear(last)) return true;
  }
  return false;
}

/**
 * Whether a text that a box cuts off only waits its turn there: the rest of a folded text, a part of
 * a map, a slide that can't be reached yet, a line of a marquee that runs, or a part of a row that a
 * transform moves, wholly outside while another part shows. When nothing of the row shows, it was moved
 * to the wrong place.
 */
function waits(text: Element, by: Element, box: DOMRect): boolean {
  if (text.closest("[inert]") || folded(by) || map(by, text)) return true;
  const clip = by.getBoundingClientRect();
  if (fades(text, by, box)) return true;
  const outside =
    box.right <= clip.left + 1 ||
    box.left >= clip.right - 1 ||
    box.bottom <= clip.top + 1 ||
    box.top >= clip.bottom - 1;
  // A label that has no room is squeezed to nothing by its own box: a chart's, say, whose table has the number.
  // One that is turned stands in a wider and higher place on the page than its box is.
  const { offsetWidth = clip.width, offsetHeight = clip.height } = by as Partial<HTMLElement>;
  const least = Math.min(clip.width, clip.height, offsetWidth, offsetHeight);
  if (least <= 1.5 && text.closest("[aria-hidden=true]")) return true;
  // Letters that an effect hides from screen readers are still there to be read, so not when half shows.
  // The name of a picture says what stands in it.
  if (outside && text.closest("[aria-hidden=true], [role=img]")) return true;
  let part = text;
  for (let el: Element | null = text; el && el !== by; el = el.parentElement) {
    if (runsOn(el)) return true;
    // What stands beside it in what moves, or beside what moves: a row's other slides, or the picture
    // that a pane of words comes in over.
    const others = [...el.children, ...(el.parentElement?.children ?? [])].filter(
      (other) => other !== part && other !== el,
    );
    if (outside && el !== text && moved(el) && others.some((other) => within(other, clip)))
      return true;
    part = el;
  }
  return false;
}

/** Whether it cuts off what reaches past it by `contain`, and not by `overflow`. */
const contained = ({ contain }: CSSStyleDeclaration) => /paint|strict|content/.test(contain);

type Cut = { where: "side" | "box"; by: Element | null };

/** Whether it stands at an angle, as a name along the slice of a chart does. */
function slanted(text: Element): boolean {
  for (let el: Element | null = text; el && el !== document.body; el = el.parentElement) {
    const { rotate, transform } = getComputedStyle(el);
    if (rotate !== "none" || (transform !== "none" && new DOMMatrix(transform).b !== 0))
      return true;
  }
  return false;
}

/**
 * What cuts a text off, if anything does: a box that hides what reaches past it, or the page's own
 * side, beyond which nobody can scroll. Text that ends in an ellipsis is cut off on purpose, and what
 * a box scrolls can be reached.
 */
function cutOf(parent: Element, boxes: DOMRect[]): Cut | undefined {
  const { left, right, top, bottom } = round(boxes);
  // A line's box is a little taller than what is drawn in it. On a path each letter has a turned one.
  const turned = parent.closest("textPath") !== null;
  const down = runsDown(parent);
  const tall = ({ width, height }: DOMRect) =>
    turned ? Math.max(width, height) : down ? width : height;
  // At an angle, what a line is taller than its box reaches past it on every side.
  const leans = !turned && slanted(parent);
  const high = leans
    ? Number.parseFloat(getComputedStyle(parent).fontSize)
    : Math.min(...boxes.map(tall));
  const slack = high * 0.2 + 1;
  const isLoose = turned || leans;
  const [slackX, slackY] = [isLoose || down ? slack : 1, isLoose || !down ? slack : 1];
  let [checkX, checkY] = [true, true];
  for (let el: Element | null = parent; el && el !== document.body; el = el.parentElement) {
    const style = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    if (style.textOverflow === "ellipsis" || style.webkitLineClamp !== "none") return;
    if (style.display === "inline") continue;
    if (/auto|scroll/.test(style.overflowX)) checkX = false;
    if (/auto|scroll/.test(style.overflowY)) checkY = false;
    const hidesX = /hidden|clip/.test(style.overflowX) || contained(style);
    const hidesY = /hidden|clip/.test(style.overflowY) || contained(style);
    if (checkX && hidesX && (left < box.left - slackX || right > box.right + slackX)) {
      return { where: "box", by: el };
    }
    if (checkY && hidesY && (top < box.top - slackY || bottom > box.bottom + slackY)) {
      return { where: "box", by: el };
    }
    if (style.position === "fixed") break;
  }
  const width = document.documentElement.clientWidth;
  if (checkX && (left + scrollX < -1 || right > width + 1)) return { where: "side", by: null };
  return undefined;
}

/** Whether a box waits out of sight as a whole, such as a pane that isn't open: nobody sees what it cuts off there. */
function away(box: Element): boolean {
  const own = box.getBoundingClientRect();
  const cut = box.parentElement && cutOf(box.parentElement, [own]);
  return Boolean(cut?.by && waits(box, cut.by, own));
}

/**
 * Whether the same words stand in the same place once more, and the boxes that cut them off show all of
 * them together: a number on two halves of which one folds down.
 */
function halved(
  { node, boxes }: Shown,
  all: readonly (Shown & { cut: Cut | undefined })[],
): boolean {
  const box = round(boxes);
  const isSame = (other: Shown) => {
    const { x, y } = round(other.boxes);
    const isThere = Math.abs(x - box.x) < 1 && Math.abs(y - box.y) < 1;
    return isThere && other.node.textContent === node.textContent;
  };
  const parts = all
    .filter(isSame)
    .flatMap(({ cut }) => cut?.by?.getBoundingClientRect() ?? [])
    .filter(({ left, right }) => left <= box.left + 1 && right >= box.right - 1)
    .sort((a, b) => a.top - b.top);
  let seen = box.top;
  // The line between two halves is no more than a pixel or two.
  for (const { top, bottom } of parts) if (top <= seen + 2) seen = Math.max(seen, bottom);
  return seen >= box.bottom - 1;
}

/** Any colour that lets nothing through: neither "rgba(…)" nor one with a part after a slash. */
const opaque = (color: string) => !/transparent|rgba|\//.test(color);

/** Whether one that comes after it lies on all of it: the half of a number that the next one has replaced. */
function replaced(box: Element): boolean {
  const own = box.getBoundingClientRect();
  for (let el = box.nextElementSibling; el; el = el.nextElementSibling) {
    const { position, backgroundColor } = getComputedStyle(el);
    if (position === "static" || !shows(el) || !opaque(backgroundColor)) continue;
    const { left, right, top, bottom } = el.getBoundingClientRect();
    const isAcross = left <= own.left + 1 && right >= own.right - 1;
    if (isAcross && top <= own.top + 1 && bottom >= own.bottom - 1) return true;
  }
  return false;
}

function cuts(): Map<Node, string> {
  const found = new Map<Node, string>();
  const all = texts().map((text) => ({ ...text, cut: cutOf(text.parent, text.boxes) }));
  for (const text of all) {
    const { node, parent, boxes, cut } = text;
    if (!cut) continue;
    if (cut.by && (waits(parent, cut.by, round(boxes)) || away(cut.by))) continue;
    if (cut.by && (halved(text, all) || replaced(cut.by))) continue;
    const by = cut.by ? `cut off by ${describe(cut.by)}` : "reaches past the side of the page";
    found.set(node, `${describe(parent)} is ${by}`.replace("is reaches", "reaches"));
  }
  return found;
}

/** Texts that can't be read in full. */
export const cutOff = (): string[] => few([...cuts().values()]);

/** Whether a box holds it that scrolls sideways, or cuts off what reaches past it. */
function scrolled(el: Element): boolean {
  for (let up = el.parentElement; up && up !== document.body; up = up.parentElement) {
    const style = getComputedStyle(up);
    if (style.overflowX !== "visible" || contained(style)) return true;
  }
  return false;
}

/** Whether the page scrolls sideways, and what sticks out the furthest. */
export function sideways(): string[] {
  const page = document.scrollingElement ?? document.documentElement;
  const width = document.documentElement.clientWidth;
  if (page.scrollWidth <= width) return [];
  const past = (el: Element) => {
    const box = el.getBoundingClientRect();
    return Math.max(box.right - width, -box.left);
  };
  const all = Array.from(document.body.querySelectorAll("*")).filter(
    (el) => shows(el) && past(el) > 0,
  );
  // Where toasts appear spans the page, so it is as wide as something else makes it, and what a box
  // scrolls makes no page wider.
  const others = all.filter((el) => !el.closest("[data-slot=toast-viewport]") && !scrolled(el));
  const out = (others.length > 0 ? others : all)
    // The one that starts it: what holds it and fits, or is only as wide as it, says less.
    .filter((el) => !Array.from(el.children).some((child) => past(child) >= past(el)))
    .sort((a, b) => past(b) - past(a))
    .slice(0, 3)
    .map((el) => `${describe(el)} by ${Math.round(past(el))}px`);
  return [
    `the page is ${page.scrollWidth}px wide in ${width}px: ${out.join(", ") || "nothing visible sticks out"}`,
  ];
}

/** Doubles the text's size, and says what doesn't fit any more that fitted before. */
export async function largeText(): Promise<string[]> {
  const before = cuts();
  document.documentElement.style.fontSize = "200%";
  await frames(2);
  await settle();
  const after = [...cuts()].filter(([node]) => !before.has(node)).map(([, problem]) => problem);
  return [...sideways(), ...few(after)];
}

import { frames, settle } from "./calm.ts";
import { describe, few } from "./describe.ts";

/** Text for screen readers only, or in something that is closed. */
const unseen = (box: DOMRect) => box.width <= 1 || box.height <= 1;

/** Whether an element can be seen at all: not hidden, not transparent, in no closed part. */
const visible = (el: Element) =>
  el.checkVisibility({ opacityProperty: true, visibilityProperty: true });

/** Every text the page shows, with its boxes. */
function texts(): { node: Node; parent: Element; boxes: DOMRect[] }[] {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const found: { node: Node; parent: Element; boxes: DOMRect[] }[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (!node.textContent?.trim() || !parent || parent.closest("script, style, option")) continue;
    if (!visible(parent)) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const boxes = Array.from(range.getClientRects()).filter((box) => !unseen(box));
    if (boxes.length > 0) found.push({ node, parent, boxes });
  }
  return found;
}

type Cut = { where: "side" | "box"; by: Element | null };

/**
 * What cuts a text off, if anything does: a box that hides what reaches past it, or the page's own
 * side, beyond which nobody can scroll. Text that ends in an ellipsis is cut off on purpose, and what
 * a box scrolls can be reached.
 */
function cutOf(parent: Element, boxes: DOMRect[]): Cut | undefined {
  const left = Math.min(...boxes.map((box) => box.left));
  const right = Math.max(...boxes.map((box) => box.right));
  const top = Math.min(...boxes.map((box) => box.top));
  const bottom = Math.max(...boxes.map((box) => box.bottom));
  // A line's box is a little taller than what is drawn in it.
  const slack = Math.min(...boxes.map((box) => box.height)) * 0.2 + 1;
  let [checkX, checkY] = [true, true];
  for (let el: Element | null = parent; el && el !== document.body; el = el.parentElement) {
    const style = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    if (el.clientWidth <= 1 && el.clientHeight <= 1 && style.overflow !== "visible") return;
    if (style.textOverflow === "ellipsis" || style.webkitLineClamp !== "none") return;
    if (style.display === "inline") continue;
    if (/auto|scroll/.test(style.overflowX)) checkX = false;
    if (/auto|scroll/.test(style.overflowY)) checkY = false;
    const hidesX = /hidden|clip/.test(style.overflowX);
    const hidesY = /hidden|clip/.test(style.overflowY);
    if (checkX && hidesX && (left < box.left - 1 || right > box.right + 1)) {
      return { where: "box", by: el };
    }
    if (checkY && hidesY && (top < box.top - slack || bottom > box.bottom + slack)) {
      return { where: "box", by: el };
    }
    if (style.position === "fixed") break;
  }
  const width = document.documentElement.clientWidth;
  if (checkX && (left + scrollX < -1 || right > width + 1)) return { where: "side", by: null };
  return undefined;
}

function cuts(): Map<Node, string> {
  const found = new Map<Node, string>();
  for (const { node, parent, boxes } of texts()) {
    const cut = cutOf(parent, boxes);
    if (!cut) continue;
    const by = cut.by ? `cut off by ${describe(cut.by)}` : "reaches past the side of the page";
    found.set(node, `${describe(parent)} is ${by}`.replace("is reaches", "reaches"));
  }
  return found;
}

/** Texts that can't be read in full. */
export const cutOff = (): string[] => few([...cuts().values()]);

/** Whether the page scrolls sideways, and what sticks out the furthest. */
export function sideways(): string[] {
  const page = document.scrollingElement ?? document.documentElement;
  const width = document.documentElement.clientWidth;
  if (page.scrollWidth <= width) return [];
  const past = (el: Element) => {
    const box = el.getBoundingClientRect();
    return Math.max(box.right - width, -box.left);
  };
  const out = Array.from(document.body.querySelectorAll("*"))
    .filter((el) => visible(el) && past(el) > 0)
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

import { frames } from "./calm.ts";
import { describe } from "./describe.ts";

export interface Graphic {
  /** Its number among all elements. */
  at: number;
  name: string;
  /** From the top left corner of the whole page, in CSS pixels. */
  box: { x: number; y: number; width: number; height: number };
}

const control =
  "a[href], button, input, select, textarea, [role=button], [role=checkbox], [role=meter], [role=option], [role=progressbar], [role=radio], [role=slider], [role=switch], [role=tab], [role^=menuitem]";

/** What is there for the eye alone. Inside a control it still says something: a check mark, a thumb. */
const decorative = (el: Element) => {
  const hidden = el.closest("[aria-hidden=true]");
  return hidden !== null && !hidden.closest(control);
};

/** Whether it shows, and is more than the pixel that text for screen readers only takes. */
function shows(el: Element): boolean {
  if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
  const { width, height } = el.getBoundingClientRect();
  if (width <= 1.5 && height <= 1.5) return false;
  return getComputedStyle(el).clipPath !== "inset(50%)";
}

const overlap = (a: Graphic["box"], b: Graphic["box"]) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** Every element, in the order of the document. Two pages of the same piece number them alike. */
const everything = () => Array.from(document.body.querySelectorAll<HTMLElement>("*"));

/**
 * Whether an element is drawn for its own sake: a text, a line or a picture, which holds nothing else,
 * or the track that a thumb runs in. A box round words isn't: without its colour the words are left.
 */
function isGraphic(el: Element): boolean {
  if (el.matches("script, style, br, title, desc, defs *") || decorative(el) || !shows(el)) {
    return false;
  }
  if (!Array.from(el.children).some(shows)) return true;
  if (el.textContent?.trim() || el instanceof SVGElement) return false;
  return el.closest(control) !== null || !el.querySelector("svg, img, canvas, video");
}

/**
 * Everything on the page that is drawn for its own sake, in groups in which none touches another: with
 * one group hidden, what changes in the place of each was drawn by it alone.
 */
export function graphics(): Graphic[][] {
  const groups: Graphic[][] = [];
  for (const [at, el] of everything().entries()) {
    if (!isGraphic(el)) continue;
    const { x, y, width, height } = el.getBoundingClientRect();
    const box = { x: x + scrollX - 1, y: y + scrollY - 1, width: width + 2, height: height + 2 };
    const graphic = { at, name: describe(el), box };
    const group = groups.find((others) => !others.some((other) => overlap(other.box, box)));
    if (group) group.push(graphic);
    else groups.push([graphic]);
  }
  return groups;
}

const hidden = document.createElement("style");
hidden.textContent = `
*, *::before, *::after { transition: none !important }
[data-hide] { visibility: hidden !important }
[data-hide] > * { visibility: visible }`;

/** Takes these out of sight, but not what they hold. With none, all are back. */
export async function hide(ats: readonly number[]): Promise<void> {
  if (!hidden.isConnected) document.head.append(hidden);
  for (const el of document.querySelectorAll("[data-hide]")) el.removeAttribute("data-hide");
  const all = everything();
  for (const at of ats) all[at]?.setAttribute("data-hide", "");
  await frames(1);
}

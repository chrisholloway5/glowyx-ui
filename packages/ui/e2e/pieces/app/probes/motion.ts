import { describe, few } from "./describe.ts";
import { paints, shows } from "./sight.ts";

/** From the window's top left corner, in CSS pixels. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** What may change without anything moving: a colour, a shadow, how see-through something is. */
const still =
  /^(opacity|visibility|filter|backdropfilter|fill|stroke|\w*shadow|\w*color|offset|computedoffset|easing|composite)$/;

const moving = (property: string) => !still.test(property.replaceAll("-", "").toLowerCase());

/** The properties through which an animation moves something. */
export function movement({ effect }: Animation): string[] {
  if (!(effect instanceof KeyframeEffect)) return [];
  // Some pages turn motion off with a duration of next to nothing.
  if (Number(effect.getComputedTiming().activeDuration) < 20) return [];
  return [...new Set(effect.getKeyframes().flatMap((frame) => Object.keys(frame)))].filter(moving);
}

/** The animations that run and never end, and those that still run though the page had time to settle. */
export function running(): string[] {
  return few(
    document.getAnimations().flatMap((animation) => {
      const { effect, playState, timeline } = animation;
      // One that follows the scroll position stands still until somebody scrolls.
      if (playState !== "running" || !(timeline instanceof DocumentTimeline)) return [];
      const target = effect instanceof KeyframeEffect ? effect.target : null;
      const name = animation instanceof CSSAnimation ? animation.animationName : "an animation";
      return [`${name} runs on ${target ? describe(target) : "the page"}`];
    }),
  );
}

/** What moved, by its element and how. */
const moved = new Set<string>();
/** Each block whose words changed, with the times at which they did. */
const reworded = new Map<Element, Set<number>>();
/** Where every element stood when the last picture was taken. */
let places = new Map<Element, Box>();
/** Blocks whose words changed since then. */
let fresh = new Set<Element>();

function boxOf(el: Element): Box {
  const { x, y, width, height } = el.getBoundingClientRect();
  return { x, y, width, height };
}

/** The block that a text is set in: when its words change, all of it may be set anew. */
function blockOf(node: Node): Element | null {
  let el = node instanceof Element ? node : node.parentElement;
  while (el && /^(inline|contents)$/.test(getComputedStyle(el).display)) el = el.parentElement;
  return el;
}

/** Whether a node that came or went is words and nothing else. */
const onlyWords = (node: Node) =>
  Boolean(node.textContent?.trim()) &&
  !(
    node instanceof Element &&
    node.matches(":is(img, svg, canvas, video), :has(img, svg, canvas, video)")
  );

function note(target: EventTarget | null, properties: string[]): void {
  if (target instanceof Element && properties.length > 0 && shows(target)) {
    moved.add(`${describe(target)} moves by itself (${properties.join(", ")})`);
  }
}

/** From now on, notes every movement that starts and every text that changes. */
export function watch(): void {
  document.addEventListener("transitionrun", ({ target, propertyName }) => {
    const seconds = getComputedStyle(target as Element).transitionDuration.split(",");
    if (Math.max(...seconds.map(Number.parseFloat)) >= 0.02) {
      note(target, [propertyName].filter(moving));
    }
  });
  document.addEventListener("animationstart", ({ target, animationName }) => {
    for (const animation of (target as Element).getAnimations({ subtree: true })) {
      if (animation instanceof CSSAnimation && animation.animationName === animationName) {
        note(target, movement(animation));
      }
    }
  });
  const { animate } = Element.prototype;
  Element.prototype.animate = function (...options) {
    const animation = animate.apply(this, options);
    note(this, movement(animation));
    return animation;
  };
  new MutationObserver((records) => {
    for (const { type, target, addedNodes, removedNodes } of records) {
      if (type === "childList" && ![...addedNodes, ...removedNodes].some(onlyWords)) continue;
      const block = blockOf(target);
      if (!block || !shows(block)) continue;
      fresh.add(block);
      const times = reworded.get(block) ?? new Set();
      reworded.set(block, times.add(Date.now()));
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true });
  look();
}

/** What moved since `watch`, and where words changed since the last look, as they stood then and now. */
export function look(): { moved: string[]; words: Box[] } {
  const words = [...fresh].flatMap((block) => [places.get(block) ?? boxOf(block), boxOf(block)]);
  fresh = new Set();
  places = new Map(Array.from(document.body.querySelectorAll("*"), (el) => [el, boxOf(el)]));
  return { moved: few([...moved]), words };
}

/** Texts that changed more often than so many times: a clock is read, but letters that run move. */
export const restless = (times: number): string[] =>
  few(
    [...reworded]
      .filter(([, changes]) => changes.size > times)
      .map(([block]) => `the words of ${describe(block)} change more than once a second`),
  );

/** The element that a place on the page belongs to most likely: the one whose own box is most like it. */
export function whose({ x, y, width, height }: Box): string {
  let [best, likest] = [document.body as Element, 0];
  for (const el of document.body.querySelectorAll("*")) {
    const box = el.getBoundingClientRect();
    const across = Math.min(x + width, box.right) - Math.max(x, box.left);
    const down = Math.min(y + height, box.bottom) - Math.max(y, box.top);
    if (across <= 0 || down <= 0) continue;
    const both = across * down;
    const alike = both / (width * height + box.width * box.height - both);
    if (alike > likest && shows(el) && paints(el)) [best, likest] = [el, alike];
  }
  return describe(best);
}

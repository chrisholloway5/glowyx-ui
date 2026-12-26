import { observeSize } from "./observe-size.js";

/** So far above its place, in px, a bar has gone up with the page: a message of one line fits beneath. */
const FREE = 96;

/** How much of the window's lower end each bar covers that sticks there. */
const covers = new Map<Element, number>();

function write(element: Element, height: number | undefined): void {
  if (covers.get(element) === height) return;
  if (height) covers.set(element, height);
  else covers.delete(element);
  const { style } = document.documentElement;
  if (covers.size === 0) style.removeProperty("--glowyx-covered-bottom");
  else style.setProperty("--glowyx-covered-bottom", `${Math.max(...covers.values())}px`);
}

/**
 * For a bar with `position: sticky` at the bottom: tells the page with `--glowyx-covered-bottom` how
 * much of the window's lower end it covers, for as long as it stands there, so that a toast or a
 * floating button can stay above it. Such a bar has its room in the page, so it can't tell its height
 * as a fixed one does with `useEdgeInset`. Returns what ends it.
 */
export function coverEdge(bar: HTMLElement): () => void {
  let frame = 0;
  function measure() {
    frame = 0;
    const { top, bottom, height } = bar.getBoundingClientRect();
    const end = window.innerHeight;
    // Where it would stick: above other bars, say.
    const stop = Number.parseFloat(getComputedStyle(bar).bottom) || 0;
    const isThere = height > 0 && top < end && end - bottom < stop + FREE;
    write(bar, isThere ? end - top : undefined);
  }
  function later() {
    frame ||= requestAnimationFrame(measure);
  }
  // Also of a box within the page: a bar may stick to the end of that one, and it to the window's.
  window.addEventListener("scroll", later, { capture: true, passive: true });
  window.addEventListener("resize", later);
  // What grows above it moves it as well.
  const stops = [bar, document.body].map((element) => observeSize(element, later));
  later();
  return () => {
    window.removeEventListener("scroll", later, { capture: true });
    window.removeEventListener("resize", later);
    for (const stop of stops) stop();
    cancelAnimationFrame(frame);
    write(bar, undefined);
  };
}

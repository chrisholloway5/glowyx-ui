import { haltScroll } from "./halt-scroll.js";

/** The farthest that people see go by, in screens. */
const SCREENS = 2;

/** Longer than any browser's ride, in ms. */
const RIDE = 1500;

/** Lets people who want to go back down stop the ride: Chromium would take them to the start all the same. */
function letStop(scroller: Element) {
  const ride = new AbortController();
  const stop = (event: Event) => {
    // On its way up a wheel may still be rolling from before the press.
    if (event instanceof WheelEvent && event.deltaY <= 0) return;
    haltScroll(scroller);
    ride.abort();
  };
  const options = { passive: true, signal: ride.signal };
  scroller.addEventListener("wheel", stop, options);
  scroller.addEventListener("touchstart", stop, options);
  setTimeout(() => ride.abort(), RIDE);
}

/** What scrolls: the element of the ref, or the page. */
export function scrollerOf(target: { current: HTMLElement | null } | undefined): Element | null {
  return target ? target.current : (document.scrollingElement ?? document.documentElement);
}

/**
 * Scrolls the page, or an area, to its start. From far down it jumps to two screens below it and only
 * rides from there: the whole way would be a long blur. A wheel turned down, or a finger, stops the ride.
 */
export function scrollToStart(scroller: Element, smooth: boolean): void {
  const near = scroller.clientHeight * SCREENS;
  // Not "auto", which would leave it to the page's scroll-behavior.
  if (smooth && scroller.scrollTop > near) scroller.scrollTo({ top: near, behavior: "instant" });
  scroller.scrollTo({ top: 0, behavior: smooth ? "smooth" : "instant" });
  if (smooth) letStop(scroller);
}

"use client";

import { flushSync } from "react-dom";
import { useReducedMotion } from "./use-reduced-motion.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface ThemeRevealOptions {
  /**
   * `"circle"` opens round the element the change came from, `"wipe"` runs from the top to the bottom,
   * `"fade"` stays in place. Default `"circle"`.
   */
  shape?: "circle" | "wipe" | "fade" | undefined;
  /** Milliseconds it takes. Default `400`, which is also the most that doesn't keep people waiting. */
  duration?: number | undefined;
}

/** The middle of the element, or of the window when there is none or it isn't shown. */
function middleOf(from: Element | null | undefined, width: number, height: number) {
  const box = from?.getBoundingClientRect();
  if (!box || (box.width === 0 && box.height === 0)) return [width / 2, height / 2] as const;
  return [box.x + box.width / 2, box.y + box.height / 2] as const;
}

/** How the new page looks when it begins to show, and when all of it does. */
function shapes(shape: ThemeRevealOptions["shape"], from: Element | null | undefined) {
  if (shape === "fade") return ["opacity:0", "opacity:1"];
  if (shape === "wipe") return ["clip-path:inset(0 0 100% 0)", "clip-path:inset(0)"];
  const { innerWidth: width, innerHeight: height } = window;
  const [x, y] = middleOf(from, width, height);
  const farthest = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
  const circle = (radius: number) => `clip-path:circle(${radius}px at ${x}px ${y}px)`;
  return [circle(0), circle(Math.ceil(farthest))];
}

/**
 * The rules of one run. They take the place of the browser's own cross-fade and are gone after it, so
 * the page transitions of the app stay as they were.
 *
 * What has a `view-transition-name` of its own would lie above the rest and change at once: for the
 * run there is one picture of the whole page. And CSS transitions are off, or the new page would still
 * be fading while it is shown.
 */
const rules = ([start, end]: readonly string[], duration: number) => `
@keyframes glowyx-use-theme-reveal { from { ${start} } to { ${end} } }
::view-transition-group(root), ::view-transition-image-pair(root), ::view-transition-old(root) {
  animation: none !important;
}
::view-transition-old(root), ::view-transition-new(root) { mix-blend-mode: normal !important }
::view-transition-new(root) {
  animation: glowyx-use-theme-reveal ${duration}ms cubic-bezier(0.2, 0.7, 0.2, 1) both !important;
}
* { view-transition-name: none !important }
:root { view-transition-name: root !important }
*, ::before, ::after { transition: none !important }`;

/**
 * Lets a change of the whole page's look spread over it. Call what it returns with the function that
 * makes the change, and with the element that the change comes from.
 *
 * Where the browser has no view transitions, in a hidden tab and with reduced motion, the change is
 * made at once.
 */
export function useThemeReveal({
  shape = "circle",
  duration = 400,
}: ThemeRevealOptions = {}): (change: () => void, from?: Element | null) => void {
  const reduced = useReducedMotion();

  return useStableCallback((change: () => void, from?: Element | null) => {
    if (
      reduced ||
      !(duration > 0) ||
      typeof document.startViewTransition !== "function" ||
      document.visibilityState === "hidden"
    ) {
      change();
      return;
    }
    const style = document.createElement("style");
    style.textContent = rules(shapes(shape, from), duration);
    document.head.append(style);
    // A run that is still going on ends by itself here. The browser makes its change all the same, and
    // first, so the last choice wins.
    const run = document.startViewTransition(() => {
      try {
        flushSync(change);
      } catch (error) {
        // Here, since Safari keeps to itself what goes wrong in a run. Thrown again, it ends the run.
        reportError(error);
        throw error;
      }
    });
    // The browser gives every press during a run to the html element, since the page lies under its own
    // picture. So a second press on the theme button would be lost: it ends the run instead, and is
    // made again on what is there.
    const press = (event: MouseEvent) => {
      if (event.target !== document.documentElement) return;
      const { clientX, clientY } = event;
      run.skipTransition();
      run.finished.then(() => {
        const init = { bubbles: true, cancelable: true, composed: true, clientX, clientY };
        document.elementFromPoint(clientX, clientY)?.dispatchEvent(new MouseEvent("click", init));
      });
    };
    document.addEventListener("click", press);
    const restore = () => {
      style.remove();
      document.removeEventListener("click", press);
    };
    run.finished.then(restore, restore);
    // Rejected when a run is cut short, which is no fault, and by an error that is reported already.
    run.ready.catch(() => {});
    run.updateCallbackDone.catch(() => {});
  });
}

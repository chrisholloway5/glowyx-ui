import { flushSync } from "react-dom";

/** Whether a chart draws itself anew right now, in the middle of the browser's round of new sizes. */
let isDrawing = false;

/**
 * Calls `onSize` before the browser paints, and again whenever one of these elements gets another size. A new size of
 * `now` is drawn in the same frame. Returns the function that stops it.
 *
 * To draw in the middle of the browser's round also runs the effects that still waited, and those watch elements too. One
 * that isn't deeper than the element that changed has no turn left in this frame, which browsers report as an error. So
 * whoever comes in the middle of a round measures at once, and watches from the next frame on.
 */
export function watchSizes(
  elements: Iterable<Element>,
  onSize: () => void,
  now?: Element,
): () => void {
  if (typeof ResizeObserver === "undefined") return () => {};
  const observer = new ResizeObserver((entries) => {
    // Any other waits for the next frame: in this one its size may change again, which browsers report as an error too.
    if (!entries.some(({ target }) => target === now)) {
      onSize();
      return;
    }
    isDrawing = true;
    try {
      flushSync(onSize);
    } finally {
      isDrawing = false;
    }
  });
  const watch = () => {
    for (const element of elements) observer.observe(element);
  };
  let frame = 0;
  if (isDrawing) {
    onSize();
    frame = requestAnimationFrame(watch);
  } else watch();
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
  };
}

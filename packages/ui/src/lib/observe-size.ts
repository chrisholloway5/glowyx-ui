/** The size of an element in CSS pixels, before any transform. */
export interface SizeEntry {
  width: number;
  height: number;
}

type Box = "border-box" | "content-box";
type OnSize = (size: SizeEntry, entry: ResizeObserverEntry) => void;
type Report = (size: SizeEntry, entry: ResizeObserverEntry) => void;

/** Changes that follow each other faster than this, in ms, may be one causing the next. */
const QUICK = 100;
/** How often a size may come straight back before it rests. */
const RETURNS = 3;

const same = (a: SizeEntry | undefined, b: SizeEntry) =>
  a !== undefined && a.width === b.width && a.height === b.height;

/**
 * Passes sizes on to `onSize`, but for one case: a callback that changes the size it watches can make
 * it swing between two sizes for ever. After a few swings it rests, and once it is quiet the size
 * that is really there is reported a last time.
 */
function settling(onSize: OnSize): { report: Report; stop: () => void } {
  let last: SizeEntry | undefined;
  let before: SizeEntry | undefined;
  let at = 0;
  let returns = 0;
  let settled = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function pass(size: SizeEntry, entry: ResizeObserverEntry): void {
    before = last;
    last = size;
    onSize(size, entry);
  }

  return {
    report(size, entry) {
      const now = performance.now();
      const quick = now - at < QUICK;
      at = now;
      clearTimeout(timer);
      if (!quick || !(same(before, size) || same(last, size))) {
        returns = 0;
        settled = false;
      } else if (same(before, size)) {
        returns += 1;
      }
      if (same(last, size)) return;
      if (returns <= RETURNS) {
        pass(size, entry);
      } else if (!settled) {
        timer = setTimeout(() => {
          settled = true;
          at = performance.now();
          pass(size, entry);
        }, QUICK);
      }
    },
    stop: () => clearTimeout(timer),
  };
}

/** Asked this way round, as the style of an element that left the page is empty. */
const isVertical = (style: CSSStyleDeclaration) => /^(vertical|sideways)/.test(style.writingMode);

/** Width and height as the page shows them: vertical text turns "inline" and "block" round. */
function sizeOf(entry: ResizeObserverEntry, box: Box): SizeEntry {
  const parts = box === "border-box" ? entry.borderBoxSize : entry.contentBoxSize;
  let inline = 0;
  let block = 0;
  // One part for each column the element is broken over.
  for (const part of parts) {
    inline = Math.max(inline, part.inlineSize);
    block += part.blockSize;
  }
  const vertical = isVertical(getComputedStyle(entry.target));
  return vertical ? { width: block, height: inline } : { width: inline, height: block };
}

interface Watch {
  observer: ResizeObserver;
  reports: WeakMap<Element, Set<Report>>;
  /** How many elements are watched. */
  count: number;
}

const watches: Partial<Record<Box, Watch>> = {};

function watchFor(box: Box): Watch {
  const existing = watches[box];
  if (existing) return existing;
  const reports: Watch["reports"] = new WeakMap();
  const observer = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const watching = reports.get(entry.target);
      if (!watching) continue;
      const size = sizeOf(entry, box);
      for (const report of [...watching]) {
        if (!watching.has(report)) continue;
        try {
          report(size, entry);
        } catch (error) {
          // For the window's error handlers, so that the others still hear of their sizes.
          reportError(error);
        }
      }
    }
  });
  const watch = { observer, reports, count: 0 };
  watches[box] = watch;
  return watch;
}

/** Without a ResizeObserver: the size as it is now. */
function measure(element: Element, box: Box): [SizeEntry, ResizeObserverEntry] {
  const { width, height } = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  const less = (...names: string[]) =>
    names.reduce((sum, name) => sum + (Number.parseFloat(style.getPropertyValue(name)) || 0), 0);
  const inner = {
    width: Math.max(
      0,
      width - less("padding-left", "padding-right", "border-left-width", "border-right-width"),
    ),
    height: Math.max(
      0,
      height - less("padding-top", "padding-bottom", "border-top-width", "border-bottom-width"),
    ),
  };
  const vertical = isVertical(style);
  const asPart = (size: SizeEntry) => [
    vertical
      ? { inlineSize: size.height, blockSize: size.width }
      : { inlineSize: size.width, blockSize: size.height },
  ];
  const entry: ResizeObserverEntry = {
    target: element,
    contentRect: new DOMRect(0, 0, inner.width, inner.height),
    borderBoxSize: asPart({ width, height }),
    contentBoxSize: asPart(inner),
    devicePixelContentBoxSize: asPart(inner),
  };
  return [box === "border-box" ? { width, height } : inner, entry];
}

/**
 * Calls `onSize` with the size of `element`, soon and at every change, before it is painted. Returns
 * the function that stops it. All elements of a page share one observer for each kind of box.
 */
export function observeSize(
  element: Element,
  onSize: OnSize,
  { box = "border-box" }: { box?: Box | undefined } = {},
): () => void {
  if (typeof ResizeObserver === "undefined") {
    let stopped = false;
    queueMicrotask(() => {
      if (!stopped) onSize(...measure(element, box));
    });
    return () => {
      stopped = true;
    };
  }

  const watch = watchFor(box);
  const { report, stop } = settling(onSize);
  let watching = watch.reports.get(element);
  if (!watching) {
    watching = new Set();
    watch.reports.set(element, watching);
    watch.count += 1;
  }
  watching.add(report);
  // Off first: Safari says nothing to a newcomer about an element that is watched already.
  watch.observer.unobserve(element);
  watch.observer.observe(element, { box });

  const mine = watching;
  return () => {
    stop();
    if (!mine.delete(report) || mine.size > 0) return;
    watch.reports.delete(element);
    watch.observer.unobserve(element);
    watch.count -= 1;
    if (watch.count > 0) return;
    watch.observer.disconnect();
    delete watches[box];
  };
}

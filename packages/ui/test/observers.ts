/**
 * Test doubles for browser APIs jsdom lacks: matchMedia, IntersectionObserver
 * and ResizeObserver. `setup.ts` installs them; tests drive them through
 * `setReducedMotion` and `triggerIntersection`.
 */

const REDUCED_MOTION = /prefers-reduced-motion:\s*reduce/;

let reducedMotion = false;
const mediaQueryLists = new Set<MockMediaQueryList>();

class MockMediaQueryList extends EventTarget implements MediaQueryList {
  readonly media: string;
  onchange: ((this: MediaQueryList, ev: MediaQueryListEvent) => unknown) | null = null;

  constructor(media: string) {
    super();
    this.media = media;
  }

  get matches(): boolean {
    return REDUCED_MOTION.test(this.media) ? reducedMotion : false;
  }

  addListener(listener: ((this: MediaQueryList, ev: MediaQueryListEvent) => unknown) | null): void {
    if (listener) this.addEventListener("change", listener as EventListener);
  }

  removeListener(
    listener: ((this: MediaQueryList, ev: MediaQueryListEvent) => unknown) | null,
  ): void {
    if (listener) this.removeEventListener("change", listener as EventListener);
  }
}

function matchMedia(query: string): MediaQueryList {
  const list = new MockMediaQueryList(query);
  mediaQueryLists.add(list);
  return list;
}

/** Switch the mocked `prefers-reduced-motion: reduce` preference and notify listeners. */
export function setReducedMotion(on: boolean): void {
  if (reducedMotion === on) return;
  reducedMotion = on;
  for (const list of mediaQueryLists) {
    if (!REDUCED_MOTION.test(list.media)) continue;
    const event = Object.assign(new Event("change"), { matches: on, media: list.media });
    list.dispatchEvent(event);
    list.onchange?.call(list, event as MediaQueryListEvent);
  }
}

export class MockIntersectionObserver implements IntersectionObserver {
  static readonly instances = new Set<MockIntersectionObserver>();

  readonly root: Element | Document | null;
  readonly rootMargin: string;
  readonly thresholds: readonly number[];
  readonly scrollMargin = "0px";
  readonly elements = new Set<Element>();
  readonly callback: IntersectionObserverCallback;

  constructor(callback: IntersectionObserverCallback, options: IntersectionObserverInit = {}) {
    this.callback = callback;
    this.root = options.root ?? null;
    this.rootMargin = options.rootMargin ?? "0px";
    const threshold = options.threshold ?? 0;
    this.thresholds = Array.isArray(threshold) ? threshold : [threshold];
    MockIntersectionObserver.instances.add(this);
  }

  observe(target: Element): void {
    this.elements.add(target);
  }

  unobserve(target: Element): void {
    this.elements.delete(target);
  }

  disconnect(): void {
    this.elements.clear();
    MockIntersectionObserver.instances.delete(this);
  }

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

/** Tell every mocked IntersectionObserver watching `el` that it entered or left the viewport. */
export function triggerIntersection(el: Element, isIntersecting: boolean): void {
  for (const observer of MockIntersectionObserver.instances) {
    if (!observer.elements.has(el)) continue;
    const rect = el.getBoundingClientRect();
    const entry: IntersectionObserverEntry = {
      target: el,
      isIntersecting,
      intersectionRatio: isIntersecting ? 1 : 0,
      boundingClientRect: rect,
      intersectionRect: rect,
      rootBounds: null,
      time: performance.now(),
    };
    observer.callback([entry], observer);
  }
}

class MockResizeObserver implements ResizeObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

/** Install the doubles on the jsdom window. Called once per test file by `setup.ts`. */
export function installObserverMocks(): void {
  window.matchMedia = matchMedia;
  window.IntersectionObserver = MockIntersectionObserver;
  window.ResizeObserver = MockResizeObserver;
  globalThis.IntersectionObserver = MockIntersectionObserver;
  globalThis.ResizeObserver = MockResizeObserver;
}

/** Return every double to its starting state. Called after each test by `setup.ts`. */
export function resetObserverMocks(): void {
  reducedMotion = false;
  mediaQueryLists.clear();
  MockIntersectionObserver.instances.clear();
}

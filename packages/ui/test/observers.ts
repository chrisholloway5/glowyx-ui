import { type Mock, vi } from "vitest";

/**
 * Test doubles for browser APIs jsdom lacks: matchMedia, IntersectionObserver,
 * ResizeObserver, animations and canvases. `setup.ts` installs the first three
 * and a `getAnimations` that answers with none; tests drive them through
 * `setReducedMotion`, `triggerIntersection`, `triggerResize` and `setAnimations`.
 * `recordAnimate` and `countCanvasCalls` are for the tests that ask for them.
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

/** What a test last said of an element, for observers that come to it later. */
const inViewport = new WeakMap<Element, boolean>();

const intersection = (target: Element, isIntersecting: boolean): IntersectionObserverEntry => {
  const rect = target.getBoundingClientRect();
  return {
    target,
    isIntersecting,
    intersectionRatio: isIntersecting ? 1 : 0,
    boundingClientRect: rect,
    intersectionRect: rect,
    rootBounds: null,
    time: performance.now(),
  };
};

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

  /** Like a browser's it speaks once by itself, though only of what `triggerIntersection` has told. */
  observe(target: Element): void {
    this.elements.add(target);
    if (!inViewport.has(target)) return;
    setTimeout(() => {
      if (!this.elements.has(target)) return;
      this.callback([intersection(target, inViewport.get(target) === true)], this);
    });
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
  inViewport.set(el, isIntersecting);
  for (const observer of [...MockIntersectionObserver.instances]) {
    if (observer.elements.has(el)) observer.callback([intersection(el, isIntersecting)], observer);
  }
}

/** Records what is observed, so a test can say that an element changed size. */
export class MockResizeObserver implements ResizeObserver {
  static readonly instances = new Set<MockResizeObserver>();

  readonly elements = new Set<Element>();
  readonly callback: ResizeObserverCallback;

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
    MockResizeObserver.instances.add(this);
  }

  observe(target: Element): void {
    this.elements.add(target);
  }

  unobserve(target: Element): void {
    this.elements.delete(target);
  }

  disconnect(): void {
    this.elements.clear();
    MockResizeObserver.instances.delete(this);
  }
}

/** Tell every mocked ResizeObserver watching `el` that its size changed. Stub the size itself first. */
export function triggerResize(el: Element, width = 0, height = 0): void {
  for (const observer of [...MockResizeObserver.instances]) {
    if (!observer.elements.has(el)) continue;
    const contentRect = new DOMRect(0, 0, width, height);
    const box = [{ inlineSize: width, blockSize: height }];
    const entry: ResizeObserverEntry = {
      target: el,
      contentRect,
      borderBoxSize: box,
      contentBoxSize: box,
      devicePixelContentBoxSize: box,
    };
    observer.callback([entry], observer);
  }
}

let animations: ReadonlyArray<Partial<CSSAnimation>> = [];

/**
 * What `getAnimations()` answers, on every element, until the test ends. Call it before rendering:
 * an effect that enters asks at mount whether its animation is still running. The default, none,
 * means "it has ended", which is also what Base UI's popups need in order to close.
 */
export function setAnimations(list: ReadonlyArray<Partial<CSSAnimation>>): void {
  animations = list;
}

export interface MockAnimation extends Partial<Animation> {
  target: Element;
  keyframes: Keyframe[] | PropertyIndexedKeyframes | null;
  options: number | KeyframeAnimationOptions | undefined;
  play: Mock<() => void>;
  pause: Mock<() => void>;
  cancel: Mock<() => void>;
}

/**
 * Gives every element an `animate` that records its calls, until the test ends. Without it, `animate`
 * stays missing.
 */
export function recordAnimate(): MockAnimation[] {
  const made: MockAnimation[] = [];
  Element.prototype.animate = function (this: Element, keyframes, options) {
    const animation: MockAnimation = {
      target: this,
      keyframes,
      options,
      play: vi.fn(),
      pause: vi.fn(),
      cancel: vi.fn(),
    };
    made.push(animation);
    return animation as unknown as Animation;
  };
  return made;
}

const { getContext } = HTMLCanvasElement.prototype;

/**
 * Gives every canvas a 2D context that counts its calls by name, until the test ends. Without it,
 * `getContext` answers `null`.
 */
export function countCanvasCalls(): Map<string, number> {
  const calls = new Map<string, number>();
  const context = new Proxy({} as Record<string | symbol, unknown>, {
    // What a test or an effect sets, such as fillStyle, is read back. Everything else is a method.
    get: (held, name) =>
      name in held
        ? held[name]
        : () => {
            calls.set(String(name), (calls.get(String(name)) ?? 0) + 1);
            return { addColorStop() {} };
          },
  });
  HTMLCanvasElement.prototype.getContext = (() => context) as unknown as typeof getContext;
  return calls;
}

export function installAnimationMocks(): void {
  Element.prototype.getAnimations = () => animations as Animation[];
}

export function resetAnimationMocks(): void {
  animations = [];
  Reflect.deleteProperty(Element.prototype, "animate");
  HTMLCanvasElement.prototype.getContext = getContext;
}

/** Install the doubles on the jsdom window. Called once per test file by `setup.ts`. */
export function installObserverMocks(): void {
  window.matchMedia = matchMedia;
  window.IntersectionObserver = MockIntersectionObserver;
  window.ResizeObserver = MockResizeObserver;
  globalThis.IntersectionObserver = MockIntersectionObserver;
  globalThis.ResizeObserver = MockResizeObserver;
  installAnimationMocks();
}

/** Return every double to its starting state. Called after each test by `setup.ts`. */
export function resetObserverMocks(): void {
  reducedMotion = false;
  mediaQueryLists.clear();
  MockIntersectionObserver.instances.clear();
  MockResizeObserver.instances.clear();
  resetAnimationMocks();
}

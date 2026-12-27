import { describe, expect, it, vi } from "vitest";
import { scrollerOf, scrollToStart } from "./scroll-to-start.js";

function area(scrollTop: number) {
  const element = document.createElement("div");
  Object.defineProperty(element, "clientHeight", { value: 500 });
  element.scrollTop = scrollTop;
  const scrollTo = vi.fn();
  element.scrollTo = scrollTo as unknown as typeof element.scrollTo;
  return { element, scrollTo };
}

describe("scrollToStart", () => {
  it("rides all the way from close by", () => {
    const { element, scrollTo } = area(900);
    scrollToStart(element, true);
    expect(scrollTo.mock.calls).toEqual([[{ top: 0, behavior: "smooth" }]]);
  });

  it("jumps to two screens below the start from far down, and rides from there", () => {
    const { element, scrollTo } = area(40_000);
    scrollToStart(element, true);
    expect(scrollTo.mock.calls).toEqual([
      [{ top: 1000, behavior: "instant" }],
      [{ top: 0, behavior: "smooth" }],
    ]);
  });

  it("stops for a finger or a wheel that turns down, but not for one that still rolls up", () => {
    const { element, scrollTo } = area(900);
    scrollToStart(element, true);
    element.scrollTop = 700;
    element.dispatchEvent(new WheelEvent("wheel", { deltaY: -40 }));
    expect(scrollTo).toHaveBeenCalledTimes(1);
    element.dispatchEvent(new WheelEvent("wheel", { deltaY: 40 }));
    // A pixel aside and back: Firefox takes a call to where it already is for nothing.
    const stop = [[{ top: 699, behavior: "instant" }], [{ top: 700, behavior: "instant" }]];
    expect(scrollTo.mock.calls.slice(1)).toEqual(stop);
    element.dispatchEvent(new Event("touchstart"));
    expect(scrollTo).toHaveBeenCalledTimes(3);

    scrollToStart(element, true);
    element.dispatchEvent(new Event("touchstart"));
    expect(scrollTo.mock.calls.slice(4)).toEqual(stop);
  });

  it("jumps at once when nothing should move", () => {
    const { element, scrollTo } = area(40_000);
    scrollToStart(element, false);
    expect(scrollTo.mock.calls).toEqual([[{ top: 0, behavior: "instant" }]]);
  });
});

describe("scrollerOf", () => {
  it("is the ref's element, or the page", () => {
    const { element } = area(0);
    expect(scrollerOf({ current: element })).toBe(element);
    expect(scrollerOf({ current: null })).toBeNull();
    expect(scrollerOf(undefined)).toBe(document.scrollingElement ?? document.documentElement);
  });
});

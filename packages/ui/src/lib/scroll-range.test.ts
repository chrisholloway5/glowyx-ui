import { afterEach, describe, expect, it, vi } from "vitest";
import { findScroller, placeInView, rangeProgress, type ScrollEdge } from "./scroll-range.js";

/** The progress of a box in a view of 100px, when its first edge is `start` px below the view's. */
const at = (start: number, size: number, from: ScrollEdge = "enter", to: ScrollEdge = "leave") =>
  rangeProgress({ start: 50 + start, size }, { start: 50, size: 100 }, from, to);

describe("rangeProgress", () => {
  it.each([
    ["smaller than", 40],
    ["as tall as", 100],
    ["taller than", 300],
  ])("goes from enter over center to leave for a box %s the view", (_, size) => {
    expect(at(100, size)).toBe(0);
    expect(at(50 - size / 2, size)).toBe(0.5);
    expect(at(-size, size)).toBe(1);
  });

  it("stays between 0 and 1", () => {
    expect(at(5000, 40)).toBe(0);
    expect(at(-5000, 40)).toBe(1);
  });

  it("counts between the edges it is given", () => {
    // The whole way is 200px here.
    expect(at(100, 100, "enter", "center")).toBe(0);
    expect(at(50, 100, "enter", "center")).toBe(0.5);
    expect(at(0, 100, "enter", "center")).toBe(1);
    expect(at(0, 100, "center", "leave")).toBe(0);
    expect(at(40, 100, 0.25, 0.75)).toBeCloseTo(0.1);
    expect(at(-60, 100, 0.25, 0.75)).toBe(1);
  });

  it("is a step when `to` doesn't come after `from`", () => {
    expect([at(1, 100, "center", "center"), at(0, 100, "center", "center")]).toEqual([0, 1]);
    expect([at(1, 100, "center", "enter"), at(-1, 100, "center", "enter")]).toEqual([0, 1]);
  });

  it("never gives NaN", () => {
    expect([at(101, 0), at(50, 0), at(-1, 0)]).toEqual([0, 0.5, 1]);
    const none = { start: 0, size: 0 };
    expect(rangeProgress(none, none, "enter", "leave")).toBe(1);
    expect(rangeProgress({ start: 1, size: 0 }, none, "enter", "leave")).toBe(0);
  });
});

/** Nests a box for each style, from the outside in, and gives them all with the innermost last. */
function nest(...styles: string[]): HTMLElement[] {
  let parent: Element = document.body;
  return styles.map((style) => {
    const box = document.createElement("div");
    box.style.cssText = style;
    parent = parent.appendChild(box);
    return box;
  });
}

/** Sizes that jsdom doesn't work out: 100px of room, and this much in it. */
function fill(el: Element, content: number): void {
  for (const side of ["Height", "Width"]) {
    Object.defineProperty(el, `client${side}`, { value: 100, configurable: true });
    Object.defineProperty(el, `scroll${side}`, { value: content, configurable: true });
  }
}

const root = document.documentElement;

afterEach(() => {
  document.body.replaceChildren();
  document.body.removeAttribute("style");
  root.removeAttribute("style");
  for (const el of [root, document.body]) {
    for (const name of ["clientHeight", "clientWidth", "scrollHeight", "scrollWidth"]) {
      Reflect.deleteProperty(el, name);
    }
  }
  vi.restoreAllMocks();
});

const last = (boxes: HTMLElement[]) => boxes[boxes.length - 1] as HTMLElement;

describe("findScroller", () => {
  it("passes by what only hides, and stops at auto and scroll", () => {
    const auto = nest("overflow: auto", "overflow: hidden", "overflow: clip", "");
    expect(findScroller(last(auto), "y")).toBe(auto[0]);
    expect(findScroller(last(auto), "x")).toBe(auto[0]);
    const scroll = nest("overflow: auto", "overflow-y: scroll", "");
    expect(findScroller(last(scroll), "y")).toBe(scroll[1]);
  });

  it("doesn't take the element itself", () => {
    expect(findScroller(last(nest("overflow: scroll")), "y")).toBeNull();
  });

  it("asks along the axis", () => {
    const boxes = nest("overflow-y: scroll", "overflow-x: scroll; overflow-y: hidden", "");
    expect(findScroller(last(boxes), "x")).toBe(boxes[1]);
    expect(findScroller(last(boxes), "y")).toBe(boxes[0]);
  });

  it("passes by a box that has nothing to scroll when the page has", () => {
    const boxes = nest("overflow: auto", "");
    fill(root, 500);
    expect(findScroller(last(boxes), "y")).toBeNull();
    fill(boxes[0] as Element, 300);
    expect(findScroller(last(boxes), "y")).toBe(boxes[0]);
  });

  it("knows whose overflow the body's is", () => {
    const el = last(nest(""));
    document.body.style.overflow = "auto";
    fill(document.body, 500);
    expect(findScroller(el, "y")).toBeNull();
    root.style.overflow = "hidden";
    expect(findScroller(el, "y")).toBe(document.body);
    // Grows with what is in it, so the page is what scrolls.
    fill(document.body, 100);
    expect(findScroller(el, "y")).toBeNull();
  });

  it("looks out of a shadow root", () => {
    const boxes = nest("overflow: scroll", "");
    const el = document.createElement("p");
    last(boxes).attachShadow({ mode: "open" }).append(el);
    expect(findScroller(el, "y")).toBe(boxes[0]);
  });
});

describe("placeInView", () => {
  function place(dir: "ltr" | "rtl", left: number, scrollLeft: number) {
    const [scroller, el] = nest(`overflow: auto; direction: ${dir}`, "") as [
      HTMLElement,
      HTMLElement,
    ];
    fill(scroller, 500);
    scroller.getBoundingClientRect = () => new DOMRect(20, 0, 100, 40);
    Object.defineProperty(scroller, "scrollLeft", { value: scrollLeft });
    el.getBoundingClientRect = () => new DOMRect(left, 0, 60, 40);
    el.getClientRects = () => [new DOMRect()] as unknown as DOMRectList;
    const found = placeInView(el, scroller, "x");
    if (!found) throw new Error("not drawn");
    return [rangeProgress(found.box, found.view, "enter", "leave"), found.offset];
  }

  it("gives the same numbers from right to left", () => {
    // 30px of it have come in at the far end, which is the right one, then the left one.
    expect(place("ltr", 90, 70)).toEqual([30 / 160, 70]);
    expect(place("rtl", -10, -70)).toEqual([30 / 160, 70]);
    expect(place("rtl", 60, 0)[1]).toBe(0);
  });

  it("says nothing of an element that isn't drawn", () => {
    expect(placeInView(last(nest("display: none")), null, "y")).toBeNull();
  });
});

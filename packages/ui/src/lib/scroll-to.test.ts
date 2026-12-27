import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type ScrollToElementOptions, scrollToElement } from "./scroll-to.js";

// jsdom lays nothing out: here is a box of 200 px in a page of 500 px. How it glides, and what sticky
// bars and nested boxes do, is in e2e/items/scroll-to.spec.ts.
let calls: { box: string; top: number; behavior: string }[];
/** Whether the boxes go where they are sent. */
let moves: boolean;
let still: boolean;

function scrolls(box: HTMLElement, height: number, scrollHeight: number) {
  let place = 0;
  Object.defineProperties(box, {
    clientHeight: { value: height, configurable: true },
    scrollHeight: { value: scrollHeight, configurable: true },
    scrollTop: { get: () => place, set: (next: number) => (place = next), configurable: true },
  });
  box.scrollTo = ((options: ScrollToOptions) => {
    calls.push({ box: box.id || "page", top: options.top ?? 0, behavior: options.behavior ?? "" });
    if (moves || options.behavior === "instant") place = options.top ?? 0;
  }) as typeof box.scrollTo;
}

const byId = (id: string) => document.getElementById(id) as HTMLElement;
const list = () => byId("list");

/** Places an element `top` px into the page, or into a box that stands 100 px into it. */
function place(element: HTMLElement, top: number, height: number, box?: HTMLElement) {
  const rect = () =>
    new DOMRect(
      0,
      top - (box ? box.scrollTop - 100 : 0) - document.documentElement.scrollTop,
      100,
      height,
    );
  element.getBoundingClientRect = rect;
  element.getClientRects = () => [rect()] as unknown as DOMRectList;
}

beforeEach(() => {
  calls = [];
  moves = true;
  still = false;
  document.body.innerHTML = `
    <div id="list" style="overflow-y:auto"><p id="row">Row</p><p id="gone">Gone</p></div>
    <h2 id="prices" style="scroll-margin-top:10px">Prices</h2>
    <button id="buy" type="button">Buy</button>`;
  scrolls(document.documentElement, 500, 3000);
  scrolls(list(), 200, 1000);
  place(list(), 100, 200);
  place(byId("row"), 600, 40, list());
  place(byId("prices"), 1500, 40);
  place(byId("buy"), 20, 40);
  vi.stubGlobal("matchMedia", () => ({ matches: still }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
  for (const name of ["clientHeight", "scrollHeight", "scrollTop", "scrollTo"]) {
    Reflect.deleteProperty(document.documentElement, name);
  }
});

const go = (target: string | Element, options?: ScrollToElementOptions) =>
  scrollToElement(target, options);

describe("scrollToElement", () => {
  it("goes to an id, and says true when it is there", async () => {
    expect(await go("prices")).toBe(true);
    expect(calls).toEqual([{ box: "page", top: 1490, behavior: "smooth" }]);
  });

  it("adds the offset to the room that the styles ask for", async () => {
    document.documentElement.style.scrollPaddingTop = "5px";
    await go("prices", { offset: 64 });
    document.documentElement.style.scrollPaddingTop = "";
    expect(calls).toEqual([{ box: "page", top: 1500 - 10 - 64 - 5, behavior: "smooth" }]);
  });

  it("moves only the box that `within` names", async () => {
    expect(await go("row", { within: list(), block: "nearest" })).toBe(true);
    expect(calls).toEqual([{ box: "list", top: 440, behavior: "smooth" }]);
    expect(await go("prices", { within: list() })).toBe(false);
  });

  it("moves the box and then the page by what is still missing", async () => {
    document.documentElement.scrollTop = 400;
    await go("row", { block: "center" });
    // In the middle of the box the row is 180 px into the page, too near its start for the middle.
    expect(calls).toEqual([
      { box: "list", top: 520, behavior: "smooth" },
      { box: "page", top: 0, behavior: "smooth" },
    ]);
  });

  it("moves nothing when it is in view, or in its place", async () => {
    expect(await go("buy", { block: "nearest" })).toBe(true);
    // Nothing is above the start of the page.
    expect(await go("buy", { offset: 80 })).toBe(true);
    expect(calls).toEqual([]);
  });

  it("goes at once when it is told to, and when the system asks for less motion", async () => {
    await go("prices", { smooth: false });
    still = true;
    await go("row", { within: list() });
    expect(calls.map(({ behavior }) => behavior)).toEqual(["instant", "instant"]);
  });

  it("goes at once in a hidden tab, which has no frames", async () => {
    const frames = vi.spyOn(window, "requestAnimationFrame");
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    expect(await go("prices")).toBe(true);
    expect(calls).toEqual([{ box: "page", top: 1490, behavior: "instant" }]);
    expect(frames).not.toHaveBeenCalled();
    hidden.mockRestore();
    frames.mockRestore();
  });

  it("finishes at once when the tab is hidden on the way", async () => {
    moves = false;
    const way = go("prices");
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(await way).toBe(true);
    expect(document.documentElement.scrollTop).toBe(1490);
    hidden.mockRestore();
  });

  it.each([
    ["a wheel", () => new WheelEvent("wheel")],
    ["a finger", () => new Event("touchmove")],
    ["a key that scrolls", () => new KeyboardEvent("keydown", { key: "PageUp" })],
  ])("stops for %s and says false", async (_, event) => {
    moves = false;
    const way = go("prices", { focus: true });
    document.documentElement.scrollTop = 300;
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift" }));
    expect(calls).toHaveLength(1);
    window.dispatchEvent(event());
    expect(await way).toBe(false);
    expect(calls.at(-1)).toEqual({ box: "page", top: 300, behavior: "instant" });
    expect(document.activeElement).toBe(document.body);
  });

  it("gives way to a second call, but not to one in another box", async () => {
    moves = false;
    const first = go("prices");
    const inList = go("row", { within: list() });
    moves = true;
    const second = go("prices", { offset: 20 });
    expect(await first).toBe(false);
    expect(await second).toBe(true);
    window.dispatchEvent(new WheelEvent("wheel"));
    expect(await inList).toBe(false);
  });

  it("stops the first glide when the second has nowhere to go", async () => {
    moves = false;
    const first = go("prices");
    expect(await go("buy", { block: "nearest" })).toBe(true);
    expect(await first).toBe(false);
    expect(calls.at(-1)).toEqual({ box: "page", top: 0, behavior: "instant" });
    void go("prices");
    expect(await go("gone", { within: document.documentElement })).toBe(false);
    expect(calls.at(-1)?.behavior).toBe("instant");
  });

  it("goes on once when the element was pushed off on the way", async () => {
    const way = go("prices");
    place(byId("prices"), 1800, 40);
    expect(await way).toBe(true);
    expect(calls.map(({ top }) => top)).toEqual([1490, 1790]);
  });

  it("goes the rest without gliding when it was pushed off on the way again", async () => {
    const tops = [1500, 1800, 2000, 2100];
    const element = byId("prices");
    // Each time the page arrives, what stands above has got higher once more.
    const real = document.documentElement.scrollTo.bind(document.documentElement);
    document.documentElement.scrollTo = ((options: ScrollToOptions) => {
      real(options);
      place(element, tops[calls.length] ?? 2100, 40);
    }) as typeof element.scrollTo;
    expect(await go("prices")).toBe(true);
    expect(calls.map(({ top, behavior }) => `${top} ${behavior}`)).toEqual([
      "1490 smooth",
      "1790 smooth",
      "1990 instant",
      "2090 instant",
    ]);
  });

  it("doesn't follow for ever what never stands still", async () => {
    const element = byId("prices");
    const real = document.documentElement.scrollTo.bind(document.documentElement);
    document.documentElement.scrollTo = ((options: ScrollToOptions) => {
      real(options);
      place(element, 1500 + calls.length * 50, 40);
    }) as typeof element.scrollTo;
    await go("prices");
    expect(calls.length).toBe(6);
  });

  it("gives a heading the focus on arrival, and leaves no tabindex behind", async () => {
    await go("prices", { focus: true });
    expect(document.activeElement).toBe(byId("prices"));
    byId("buy").focus();
    expect(byId("prices").hasAttribute("tabindex")).toBe(false);
  });

  it("leaves the focus with somebody who went into a field on the way", async () => {
    const field = document.body.appendChild(document.createElement("textarea"));
    byId("buy").focus();
    const way = go("prices", { focus: true });
    field.focus();
    expect(await way).toBe(true);
    expect(document.activeElement).toBe(field);
    // Whoever was in it before, and asks to go elsewhere, is taken there.
    await go("prices", { focus: true });
    expect(document.activeElement).toBe(byId("prices"));
    field.remove();
  });

  it("says false for an unknown id, and for what isn't drawn or in the page", async () => {
    expect(await go("nowhere")).toBe(false);
    expect(await go("gone")).toBe(false);
    expect(await go(document.createElement("p"))).toBe(false);
  });
});

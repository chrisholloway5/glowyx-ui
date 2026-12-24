import { afterEach, expect, it, vi } from "vitest";
import { keepAboveKeyboard } from "./above-keyboard.js";

/** jsdom has no visual viewport. */
function phone(height: number) {
  const view = Object.assign(new EventTarget(), { height, offsetTop: 0, scale: 1 });
  vi.stubGlobal("innerHeight", height);
  vi.stubGlobal("visualViewport", view);
  return (now: { height: number; offsetTop?: number; scale?: number }) => {
    Object.assign(view, { offsetTop: 0, scale: 1 }, now);
    view.dispatchEvent(new Event("resize"));
  };
}

const gone = (box: HTMLElement) =>
  ["above", "below"].map((side) => box.style.getPropertyValue(`--glowyx-keyboard-${side}`));

afterEach(() => vi.unstubAllGlobals());

it("says what the keyboard covers, and what has moved out above", () => {
  const change = phone(800);
  const box = document.createElement("div");
  const stop = keepAboveKeyboard(box);
  expect(gone(box)).toEqual(["0px", "0px"]);
  change({ height: 500 });
  expect(gone(box)).toEqual(["0px", "300px"]);
  change({ height: 500, offsetTop: 120 });
  expect(gone(box)).toEqual(["120px", "180px"]);
  change({ height: 800 });
  expect(gone(box)).toEqual(["0px", "0px"]);
  stop();
  change({ height: 500 });
  expect(gone(box)).toEqual(["0px", "0px"]);
});

it("takes neither a toolbar nor zooming in for a keyboard", () => {
  const change = phone(800);
  const box = document.createElement("div");
  keepAboveKeyboard(box);
  change({ height: 744 });
  expect(gone(box)).toEqual(["0px", "0px"]);
  change({ height: 400, scale: 2, offsetTop: 90 });
  expect(gone(box)).toEqual(["0px", "0px"]);
});

it("does nothing where the browser can't tell", () => {
  const box = document.createElement("div");
  vi.stubGlobal("visualViewport", undefined);
  expect(() => keepAboveKeyboard(box)()).not.toThrow();
  expect(box.getAttribute("style")).toBeNull();
});

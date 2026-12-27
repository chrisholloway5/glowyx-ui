import { afterEach, describe, expect, it, vi } from "vitest";
import { focusInBar } from "./focus-in-bar.js";

/** Draws a field at 10 to 50 px, and says how it got the focus. jsdom knows neither places nor what is on top. */
function put(html: string, { top = 10, cover = false, isPhone = false } = {}) {
  document.body.innerHTML = html;
  const field = document.querySelector("input") as HTMLInputElement;
  field.getBoundingClientRect = () => new DOMRect(0, top, 200, 40);
  const onTop = cover ? document.body : field;
  Object.assign(document, { elementFromPoint: () => onTop });
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: isPhone } as MediaQueryList);
  const focus = vi.spyOn(field, "focus");
  focusInBar(field);
  expect(document.activeElement).toBe(field);
  return focus.mock.calls[0]?.[0]?.preventScroll;
}

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(document, "elementFromPoint");
  document.body.innerHTML = "";
});

describe("focusInBar", () => {
  const inBar = '<header style="position: sticky"><p><input></p></header>';

  it("leaves the page where it is for what is in sight in a bar that sticks", () => {
    expect(put(inBar)).toBe(true);
    expect(put('<div style="position: fixed"><input></div>')).toBe(true);
  });

  it("lets the browser bring up what is in the page, or behind something else", () => {
    expect(put("<main><input></main>")).toBe(false);
    expect(put(inBar, { cover: true })).toBe(false);
  });

  it("lets a phone bring up what its keyboard would cover", () => {
    const low = { top: window.innerHeight - 60 };
    expect(put(inBar, low)).toBe(true);
    expect(put(inBar, { ...low, isPhone: true })).toBe(false);
    expect(put(inBar, { isPhone: true })).toBe(true);
  });

  it("takes nothing, and a page that can't say what is where", () => {
    expect(() => focusInBar(null)).not.toThrow();
    document.body.innerHTML = inBar;
    focusInBar(document.querySelector("input"));
    expect(document.activeElement).toBe(document.querySelector("input"));
  });
});

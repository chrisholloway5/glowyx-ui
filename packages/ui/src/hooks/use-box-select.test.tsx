import { fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type BoxSelectRect, type UseBoxSelectOptions, useBoxSelect } from "./use-box-select.js";

let rect: BoxSelectRect | null = null;
const onSelect = vi.fn();
const onEnd = vi.fn();
const ids = () => onSelect.mock.calls.map(([found]) => (found as string[]).join(""));

/** Each file is 40 wide and high, in an area of 300 by 300 at 100, 100 with an edge of 1. */
const files = { a: [10, 10], b: [70, 10], c: [10, 70], d: [10, 340] } as const;

function Files(options: Partial<UseBoxSelectOptions>) {
  const { rect: box, boxProps } = useBoxSelect({ onSelect, onEnd, ...options });
  rect = box;
  return (
    <div {...boxProps} data-id="area" data-testid="area">
      {Object.keys(files).map((id) => (
        <div key={id} data-id={id} data-testid={id} />
      ))}
      <button type="button">Open</button>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: stands for a control that somebody has made */}
      <span tabIndex={0}>Own</span>
    </div>
  );
}

/** Drawn in a card that is an item of something else. */
function InCard() {
  const { boxProps } = useBoxSelect({ onSelect });
  return (
    <div data-id="card">
      <div {...boxProps} data-testid="area">
        <div data-id="a" data-testid="a" />
      </div>
    </div>
  );
}

let scroll = { left: 0, top: 0 };
const area = () => screen.getByTestId("area");

/** jsdom lays nothing out, so everything gets its place here. */
function setUp(options: Partial<UseBoxSelectOptions> = {}, wrapper?: typeof StrictMode) {
  const page = render(<Files {...options} />, wrapper && { wrapper });
  const sizes = { clientLeft: 1, clientTop: 1, clientWidth: 285, clientHeight: 298 };
  for (const [name, value] of Object.entries({ ...sizes, scrollWidth: 285, scrollHeight: 400 }))
    Object.defineProperty(area(), name, { configurable: true, value });
  Object.defineProperties(area(), {
    scrollLeft: { configurable: true, get: () => scroll.left },
    scrollTop: { configurable: true, get: () => scroll.top },
  });
  area().style.overflowY = "auto";
  area().scrollBy = ((by: ScrollToOptions) => {
    const top = Math.max(0, Math.min(102, scroll.top + (by.top ?? 0)));
    if (top === scroll.top) return;
    scroll = { ...scroll, top };
    fireEvent.scroll(area());
  }) as Element["scrollBy"];
  area().getBoundingClientRect = () => new DOMRect(100, 100, 300, 300);
  for (const [id, [x, y]] of Object.entries(files))
    screen.getByTestId(id).getBoundingClientRect = () =>
      new DOMRect(101 + x - scroll.left, 101 + y - scroll.top, 40, 40);
  return page;
}

/** At a place in the area, without its edge. */
function pointer(type: string, x: number, y: number, init: PointerEventInit = {}, target = area()) {
  fireEvent(
    target,
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: 101 + x,
      clientY: 101 + y,
      pointerId: 1,
      pointerType: "mouse",
      buttons: type === "pointerup" ? 0 : 1,
      ...init,
    }),
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  scroll = { left: 0, top: 0 };
  onSelect.mockReset();
  onEnd.mockReset();
});
afterEach(() => vi.useRealTimers());

describe("useBoxSelect", () => {
  it("tells what the box touches, once for each change", () => {
    setUp();
    pointer("pointerdown", 5, 5);
    pointer("pointermove", 20, 20);
    expect(rect).toEqual({ x: 5, y: 5, width: 15, height: 15 });
    pointer("pointermove", 25, 25);
    pointer("pointermove", 80, 80);
    pointer("pointermove", 20, 20);
    expect(ids()).toEqual(["a", "abc", "a"]);
    expect(onSelect).toHaveBeenLastCalledWith(["a"], { additive: false });
    pointer("pointerup", 20, 20);
    expect(rect).toBeNull();
    expect(onEnd.mock.calls).toEqual([[{ canceled: false }]]);
  });

  it("draws to every side", () => {
    setUp();
    pointer("pointerdown", 60, 60);
    pointer("pointermove", 45, 45);
    expect(rect).toEqual({ x: 45, y: 45, width: 15, height: 15 });
    expect(ids()).toEqual(["a"]);
    // Beside it, though as high.
    pointer("pointermove", 65, 20);
    expect(ids()).toEqual(["a", ""]);
  });

  it("says whether a key was held at the start", () => {
    setUp();
    pointer("pointerdown", 5, 5, { shiftKey: true });
    pointer("pointermove", 20, 20);
    expect(onSelect).toHaveBeenLastCalledWith(["a"], { additive: true });
    pointer("pointerup", 20, 20);
    pointer("pointerdown", 5, 5);
    pointer("pointermove", 20, 20, { shiftKey: true });
    expect(onSelect).toHaveBeenLastCalledWith(["a"], { additive: false });
    pointer("pointerup", 20, 20);
    pointer("pointerdown", 5, 5, { metaKey: true });
    pointer("pointermove", 20, 20);
    expect(onSelect).toHaveBeenLastCalledWith(["a"], { additive: true });
  });

  it("takes a click beside the items for a choice of none", () => {
    setUp();
    pointer("pointerdown", 60, 60);
    pointer("pointermove", 62, 62);
    expect(rect).toBeNull();
    pointer("pointerup", 62, 62);
    expect(onSelect.mock.calls).toEqual([[[], { additive: false }]]);
    pointer("pointerdown", 60, 60, { ctrlKey: true });
    pointer("pointerup", 60, 60, { ctrlKey: true });
    expect(onSelect).toHaveBeenCalledTimes(1);
    // Somebody thinks better of it before the button is up.
    pointer("pointerdown", 60, 60);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("begins in an area that lies in an item of something else", () => {
    render(<InCard />);
    area().getBoundingClientRect = () => new DOMRect(0, 0, 500, 500);
    Object.defineProperty(area(), "clientWidth", { value: 500 });
    Object.defineProperty(area(), "clientHeight", { value: 500 });
    pointer("pointerdown", 60, 60);
    pointer("pointerup", 60, 60);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("leaves items, buttons, the bar that scrolls, other buttons of the mouse and fingers alone", () => {
    setUp();
    const tryFrom = (x: number, init: PointerEventInit = {}, target?: HTMLElement) => {
      pointer("pointerdown", x, 60, init, target);
      pointer("pointermove", 5, 5, init);
      pointer("pointerup", 5, 5, init);
    };
    tryFrom(20, {}, screen.getByTestId("a"));
    tryFrom(200, {}, screen.getByRole("button"));
    tryFrom(200, {}, screen.getByText("Own"));
    tryFrom(290);
    tryFrom(-1);
    tryFrom(200, { button: 2, buttons: 2 });
    tryFrom(200, { pointerType: "touch" });
    expect(onSelect).not.toHaveBeenCalled();
    expect(onEnd).not.toHaveBeenCalled();
    tryFrom(200);
    expect(ids()).toEqual(["ab"]);
  });

  it("scrolls along while the pointer rests at an edge, and never past the end", () => {
    setUp();
    pointer("pointerdown", 5, 200);
    pointer("pointermove", 60, 330);
    expect(ids()).toEqual([""]);
    vi.advanceTimersByTime(1000);
    fireEvent.scroll(area());
    expect(scroll.top).toBe(102);
    expect(rect).toEqual({ x: 5, y: 200, width: 55, height: 200 });
    expect(ids()).toEqual(["", "d"]);
    pointer("pointerup", 60, 330);
    vi.advanceTimersByTime(1000);
    expect(vi.getTimerCount()).toBe(0);

    pointer("pointerdown", 60, 250);
    pointer("pointermove", 60, 5);
    vi.advanceTimersByTime(1000);
    expect(scroll.top).toBe(0);
    expect(rect).toEqual({ x: 60, y: 5, width: 0, height: 347 });
    pointer("pointerup", 60, 5);
  });

  it("scrolls each way what scrolls that way, though only something around it does", () => {
    render(
      <div data-testid="around">
        <Files />
      </div>,
    );
    const around = screen.getByTestId("around");
    const size = (element: HTMLElement, sizes: Record<string, number>) => {
      for (const [name, value] of Object.entries(sizes))
        Object.defineProperty(element, name, { configurable: true, value });
      element.getBoundingClientRect = () => new DOMRect(100, 100, 300, 300);
      const scrollBy = vi.fn();
      element.scrollBy = scrollBy as Element["scrollBy"];
      return scrollBy;
    };
    const width = { clientWidth: 300, clientHeight: 300 };
    const sideways = size(area(), { ...width, scrollWidth: 900, scrollHeight: 300 });
    const upright = size(around, { ...width, scrollWidth: 300, scrollHeight: 900 });
    area().style.overflowX = "auto";
    around.style.overflowY = "auto";
    pointer("pointerdown", 150, 150);
    pointer("pointermove", 298, 298);
    vi.advanceTimersByTime(40);
    expect(sideways).toHaveBeenCalledWith({ left: expect.any(Number), behavior: "instant" });
    expect(upright).toHaveBeenCalledWith({ top: expect.any(Number), behavior: "instant" });
    pointer("pointerup", 298, 298);
  });

  it("tells the newest function what a box touches that scrolls under a still pointer", () => {
    const { rerender } = setUp();
    pointer("pointerdown", 5, 200);
    pointer("pointermove", 60, 330);
    const newest = vi.fn();
    rerender(<Files onSelect={newest} />);
    vi.advanceTimersByTime(1000);
    fireEvent.scroll(area());
    expect(newest).toHaveBeenLastCalledWith(["d"], { additive: false });
    pointer("pointerup", 60, 330);
  });

  it("is canceled by Escape, by a lost pointer and when it is turned off", () => {
    const { rerender } = setUp();
    const draw = () => {
      pointer("pointerdown", 5, 5);
      pointer("pointermove", 20, 20);
      expect(rect).not.toBeNull();
    };
    draw();
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(rect).toBeNull();
    draw();
    pointer("pointercancel", 20, 20);
    expect(rect).toBeNull();
    draw();
    rerender(<Files enabled={false} />);
    expect(rect).toBeNull();
    expect(onEnd.mock.calls).toEqual([
      [{ canceled: true }],
      [{ canceled: true }],
      [{ canceled: true }],
    ]);
    pointer("pointerdown", 5, 5);
    pointer("pointermove", 20, 20);
    expect(rect).toBeNull();
  });

  it("leaves nothing behind when it goes, also in StrictMode", () => {
    const { unmount } = setUp({}, StrictMode);
    pointer("pointerdown", 5, 5);
    pointer("pointermove", 20, 20);
    expect(ids()).toEqual(["a"]);
    unmount();
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
    fireEvent.scroll(document);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("draws nothing on a server", () => {
    expect(renderToString(<Files />)).toContain("user-select:none");
    expect(rect).toBeNull();
  });
});

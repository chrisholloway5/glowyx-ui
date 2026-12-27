import { act, fireEvent, render, screen } from "@testing-library/react";
import { type RefObject, useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useFocusInSight } from "./use-focus-in-sight.js";

type Place = (target: HTMLElement) => number | null;

function Cards({ place }: { place: Place }) {
  const ref = useRef<HTMLDivElement>(null);
  useFocusInSight(ref as RefObject<HTMLDivElement>, place);
  return (
    <div data-testid="box" style={{ overflowY: "scroll" }}>
      <div ref={ref}>
        <a href="#first">First</a>
        <a href="#second">Second</a>
        <input aria-label="Name" />
      </div>
    </div>
  );
}

const box = () => screen.getByTestId("box");
const link = (name: string) => screen.getByRole("link", { name });
const frame = () => act(() => vi.advanceTimersByTime(16));
const tabTo = (element: HTMLElement) => {
  fireEvent.keyDown(document.body, { key: "Tab" });
  act(() => element.focus());
};

const scrollTo = vi.fn();
/** jsdom has no `:focus-visible` of its own that tells a key from a pointer. */
let visible = true;

beforeEach(() => {
  visible = true;
  vi.useFakeTimers();
  const { matches } = Element.prototype;
  vi.spyOn(Element.prototype, "matches").mockImplementation(function (this: Element, selector) {
    return selector === ":focus-visible" ? visible : matches.call(this, selector);
  });
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(1000);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(200);
  scrollTo.mockReset();
  Element.prototype.scrollTo = scrollTo;
});
afterEach(() => {
  Reflect.deleteProperty(Element.prototype, "scrollTo");
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useFocusInSight", () => {
  it("scrolls the box to the place it is given, once, a frame after the focus", () => {
    const place = vi.fn<Place>(() => 300);
    render(<Cards place={place} />);
    tabTo(link("First"));
    expect(place).not.toHaveBeenCalled();
    frame();
    expect(place).toHaveBeenCalledExactlyOnceWith(link("First"));
    expect(scrollTo.mock.contexts).toEqual([box()]);
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 300, behavior: "instant" });
  });

  it("answers once more when the browser scrolls a few frames later, as Safari does, and no more after a key", () => {
    scrollTo.mockImplementation(function (this: Element, { top }: ScrollToOptions) {
      this.scrollTop = top ?? 0;
    });
    const place = vi.fn<Place>(() => 300);
    render(<Cards place={place} />);
    tabTo(link("First"));
    for (let turn = 0; turn < 3; turn++) frame();
    expect(place).toHaveBeenCalledTimes(1);
    box().scrollTop = 120;
    frame();
    expect(box().scrollTop).toBe(300);

    fireEvent.keyDown(link("First"), { key: "ArrowUp" });
    box().scrollTop = 120;
    frame();
    expect(box().scrollTop).toBe(120);

    // Later it is somebody who scrolls.
    tabTo(link("Second"));
    for (let turn = 0; turn < 12; turn++) frame();
    box().scrollTop = 120;
    frame();
    expect(box().scrollTop).toBe(120);
  });

  it("does nothing for null and for a place that is no number", () => {
    const place = vi.fn<Place>().mockReturnValueOnce(null).mockReturnValueOnce(Number.NaN);
    render(<Cards place={place} />);
    tabTo(link("First"));
    frame();
    tabTo(link("Second"));
    frame();
    expect(place).toHaveBeenCalledTimes(2);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it.each([
    [-50, 0],
    [5000, 800],
    [Number.POSITIVE_INFINITY, 800],
  ])("holds %s to what can be scrolled", (to, top) => {
    render(<Cards place={() => to} />);
    tabTo(link("First"));
    frame();
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top, behavior: "instant" });
  });

  it("leaves the page alone when a pointer brought the focus, in a text field too", () => {
    const place = vi.fn<Place>(() => 300);
    render(<Cards place={place} />);
    fireEvent.pointerDown(screen.getByRole("textbox"));
    act(() => screen.getByRole("textbox").focus());
    frame();
    visible = false;
    tabTo(link("First"));
    frame();
    expect(place).not.toHaveBeenCalled();
  });

  it("follows the second of two quick Tabs only", () => {
    const place = vi.fn<Place>(() => 300);
    render(<Cards place={place} />);
    tabTo(link("First"));
    tabTo(link("Second"));
    frame();
    expect(place).toHaveBeenCalledExactlyOnceWith(link("Second"));
  });

  it("drops focus that has left again", () => {
    const place = vi.fn<Place>(() => 300);
    render(<Cards place={place} />);
    tabTo(link("First"));
    act(() => link("First").blur());
    frame();
    expect(place).not.toHaveBeenCalled();
  });

  it("doesn't scroll back when the window gets its focus back", () => {
    const place = vi.fn<Place>(() => 300);
    render(<Cards place={place} />);
    tabTo(link("First"));
    frame();
    // The element stays the active one while another window is in front.
    fireEvent.focusOut(link("First"));
    fireEvent.focusIn(link("First"));
    frame();
    expect(place).toHaveBeenCalledTimes(1);
  });

  it("asks the newest function, and is gone after unmounting", () => {
    const old = vi.fn<Place>(() => 1);
    const place = vi.fn<Place>(() => 2);
    const { rerender, unmount } = render(<Cards place={old} />);
    rerender(<Cards place={place} />);
    tabTo(link("First"));
    frame();
    tabTo(link("Second"));
    unmount();
    frame();
    expect(old).not.toHaveBeenCalled();
    expect(place).toHaveBeenCalledTimes(1);
  });
});

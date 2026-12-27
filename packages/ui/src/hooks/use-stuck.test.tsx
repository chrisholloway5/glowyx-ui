import { act, render, screen } from "@testing-library/react";
import { type CSSProperties, StrictMode, useLayoutEffect, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { triggerResize } from "../../test/observers.js";
import { type UseStuckOptions, useStuck } from "./use-stuck.js";

const seen = vi.fn();
/** How far the box is scrolled. */
let scroll = { top: 0, left: 0 };
/** Where the element stands in the content without sticking: 100 by 40, in a view of 300 by 200. */
let natural = { top: 50, left: 150 };

/** What a browser does with a sticky element, as jsdom has no layout. */
function place(element: HTMLElement): DOMRect {
  const { position, display, top, bottom, right } = element.style;
  if (display === "none") return new DOMRect();
  let y = natural.top - scroll.top;
  let x = natural.left - scroll.left;
  if (position === "sticky") {
    if (top) y = Math.max(y, Number.parseFloat(top));
    if (bottom) y = Math.min(y, 200 - 40 - Number.parseFloat(bottom));
    if (right) x = Math.min(x, 300 - 100 - Number.parseFloat(right));
  }
  return new DOMRect(x, y, 100, 40);
}

beforeEach(() => {
  scroll = { top: 0, left: 0 };
  natural = { top: 50, left: 150 };
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const own = this instanceof HTMLElement && this.dataset.testid === "box";
    return own ? place(this) : new DOMRect(0, 0, 300, 200);
  });
  vi.spyOn(Element.prototype, "scrollTop", "get").mockImplementation(() => scroll.top);
  vi.spyOn(Element.prototype, "scrollLeft", "get").mockImplementation(() => scroll.left);
});
afterEach(() => {
  vi.restoreAllMocks();
  seen.mockClear();
});

function Box({
  shown = true,
  style = { top: 0 },
  ...options
}: UseStuckOptions & { shown?: boolean; style?: CSSProperties }) {
  const box = useRef<HTMLDivElement>(null);
  const stuck = useStuck(box, options);
  useLayoutEffect(() => {
    seen(stuck);
  });
  return (
    <>
      <output>{stuck ? "stuck" : "free"}</output>
      <div data-testid="scroller">
        {shown && <div ref={box} data-testid="box" style={{ position: "sticky", ...style }} />}
      </div>
    </>
  );
}

const text = () => screen.getByRole("status").textContent;
const scrollTo = (top: number, left = 0) =>
  act(() => {
    scroll = { top, left };
    screen.getByTestId("scroller").dispatchEvent(new Event("scroll"));
  });

describe("useStuck", () => {
  it("is false on a server, and in its place", () => {
    expect(renderToString(<Box />)).toContain("free");
    render(<Box />);
    expect(text()).toBe("free");
  });

  it("is true once it is scrolled past its place, and false when scrolled back", () => {
    render(<Box />);
    scrollTo(50);
    expect(text()).toBe("free");
    scrollTo(60);
    expect(text()).toBe("stuck");
    scrollTo(10);
    expect(text()).toBe("free");
  });

  it("is true at once in a box that is scrolled already", () => {
    scroll.top = 60;
    render(<Box />);
    expect(text()).toBe("stuck");
  });

  it("counts the distance to the edge that CSS asks for", () => {
    render(<Box style={{ top: 20 }} />);
    scrollTo(40);
    expect(text()).toBe("stuck");
    scrollTo(20);
    expect(text()).toBe("free");
  });

  it("knows the bottom edge", () => {
    natural.top = 250;
    render(<Box style={{ bottom: 0 }} edge="bottom" />);
    expect(text()).toBe("stuck");
    scrollTo(150);
    expect(text()).toBe("free");
  });

  it("tells one edge from the other", () => {
    natural.top = 250;
    render(<Box style={{ top: 0, bottom: 0 }} />);
    // It sticks to the bottom now, which isn't the edge that was asked for.
    expect(text()).toBe("free");
    scrollTo(260);
    expect(text()).toBe("stuck");
  });

  it("takes the right edge for the start from right to left", () => {
    render(<Box style={{ right: 0, direction: "rtl" }} edge="start" />);
    expect(text()).toBe("free");
    scrollTo(0, -100);
    expect(text()).toBe("stuck");
  });

  it("measures again when a size changes", () => {
    render(<Box />);
    scrollTo(60);
    expect(text()).toBe("stuck");
    natural.top = 80;
    act(() => triggerResize(screen.getByTestId("scroller"), 300, 230));
    expect(text()).toBe("free");
  });

  it("renders only when the answer changes, and measures nothing while scrolling", () => {
    render(<Box />);
    seen.mockClear();
    const set = vi.spyOn(screen.getByTestId("box").style, "setProperty");
    scrollTo(20);
    expect(seen).not.toHaveBeenCalled();
    scrollTo(60);
    scrollTo(61);
    expect(seen).toHaveBeenCalledTimes(1);
    scrollTo(10);
    expect(seen).toHaveBeenCalledTimes(2);
    expect(set).not.toHaveBeenCalled();
  });

  it("finds its place again when something before it has grown, which nobody tells", () => {
    const extent = vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(1000);
    render(<Box />);
    scrollTo(60);
    expect(text()).toBe("stuck");
    natural.top = 150;
    extent.mockReturnValue(1100);
    scrollTo(100);
    expect(text()).toBe("free");
    scrollTo(160);
    expect(text()).toBe("stuck");
  });

  it("puts the inline position back that was there before", () => {
    render(<Box />);
    expect(screen.getByTestId("box").style.position).toBe("sticky");
    expect(screen.getByTestId("box").style.getPropertyPriority("position")).toBe("");
  });

  it("is false while there is no element or no size, and finds one that comes later", () => {
    const { rerender } = render(<Box />);
    scrollTo(60);
    expect(text()).toBe("stuck");
    rerender(<Box shown={false} />);
    expect(text()).toBe("free");
    scrollTo(70);
    rerender(<Box />);
    expect(text()).toBe("stuck");
    rerender(<Box style={{ top: 0, display: "none" }} />);
    act(() => triggerResize(screen.getByTestId("box")));
    expect(text()).toBe("free");
  });

  it("follows another edge", () => {
    natural.top = 250;
    const { rerender } = render(<Box style={{ bottom: 0 }} />);
    expect(text()).toBe("free");
    rerender(<Box style={{ bottom: 0 }} edge="bottom" />);
    expect(text()).toBe("stuck");
  });

  it("listens to nothing after unmounting, also in StrictMode", () => {
    const { unmount } = render(<Box />, { wrapper: StrictMode });
    scrollTo(60);
    expect(text()).toBe("stuck");
    const scroller = screen.getByTestId("scroller");
    unmount();
    const read = vi.mocked(Element.prototype.getBoundingClientRect);
    read.mockClear();
    document.body.append(scroller);
    scroller.dispatchEvent(new Event("scroll"));
    triggerResize(scroller, 300, 200);
    scroller.remove();
    expect(read).not.toHaveBeenCalled();
  });
});

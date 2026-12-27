import { act, fireEvent, render, screen } from "@testing-library/react";
import { type CSSProperties, StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setReducedMotion } from "../../test/observers.js";
import { type UseDragScrollOptions, useDragScroll } from "./use-drag-scroll.js";

/** How far the box can be scrolled, and where its stops are, if it has any. */
let room = 1000;
let stops = 0;
const onClick = vi.fn();

function Row({ style, ...options }: UseDragScrollOptions & { style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useDragScroll(ref, options);
  return (
    <>
      <output>{dragging ? "dragging" : "still"}</output>
      <div ref={ref} data-testid="row" style={{ scrollSnapType: "x mandatory", ...style }}>
        <button type="button" onClick={onClick}>
          Card
        </button>
      </div>
    </>
  );
}

const row = () => screen.getByTestId("row");
const state = () => screen.getByRole("status").textContent;

let now = 0;
function pointer(type: "down" | "move" | "up", x: number, init: PointerEventInit = {}) {
  now += 10;
  const event = new PointerEvent(`pointer${type}`, {
    bubbles: true,
    cancelable: true,
    pointerId: 1,
    isPrimary: true,
    button: type === "move" ? -1 : 0,
    buttons: type === "up" ? 0 : 1,
    pointerType: "mouse",
    clientX: x,
    clientY: 20,
    ...init,
  });
  Object.defineProperty(event, "timeStamp", { value: now });
  fireEvent(screen.getByRole("button"), event);
}
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
/** To the left by so many pixels, past the 6 that belong to a click. */
function drag(by: number, init?: PointerEventInit) {
  pointer("down", 500, init);
  pointer("move", 494 - by / 2, init);
  pointer("move", 494 - by, init);
  wait(20);
}
/** A rest before letting go, so that nothing glides. */
const rest = () => {
  now += 500;
};

beforeEach(() => {
  now = 0;
  room = 1000;
  stops = 0;
  onClick.mockClear();
  vi.useFakeTimers({
    toFake: [
      "setTimeout",
      "clearTimeout",
      "requestAnimationFrame",
      "cancelAnimationFrame",
      "performance",
    ],
  });
  // What a browser does with a box that scrolls: jsdom has no layout.
  Element.prototype.scrollTo = function (this: HTMLElement, to?: ScrollToOptions | number) {
    if (typeof to !== "object") return;
    let left = Math.min(room, Math.max(0, to.left ?? this.scrollLeft));
    if (stops && this.style.scrollSnapType !== "none") left = Math.round(left / stops) * stops;
    this.scrollLeft = left;
  };
  Element.prototype.scrollBy = function (this: HTMLElement, by?: ScrollToOptions | number) {
    if (typeof by !== "object" || !by.left) return;
    const left = this.scrollLeft + by.left;
    // To none that lies behind.
    const next =
      by.left > 0
        ? Math.floor(this.scrollLeft / stops) + 1
        : Math.ceil(this.scrollLeft / stops) - 1;
    const isFree = !stops || this.style.scrollSnapType === "none";
    this.scrollTo({
      left: isFree
        ? left
        : by.left > 0
          ? Math.max(left, next * stops)
          : Math.min(left, next * stops),
    });
  };
});
afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(Element.prototype, "scrollTo");
  Reflect.deleteProperty(Element.prototype, "scrollBy");
});

describe("useDragScroll", () => {
  it("goes along with the mouse, and says so meanwhile", () => {
    render(<Row />);
    drag(100);
    expect(row().scrollLeft).toBe(100);
    expect(state()).toBe("dragging");
    // Nothing holds it back meanwhile.
    expect(row().style.scrollSnapType).toBe("none");
    rest();
    pointer("move", 394);
    now += 200;
    pointer("up", 394);
    wait(1000);
    expect(state()).toBe("still");
    expect(row().scrollLeft).toBe(100);
    expect(row().style.scrollSnapType).toBe("x mandatory");
    expect(row().style.scrollBehavior).toBe("");
  });

  it("glides on after a throw, slower and slower, up to the end", () => {
    render(<Row />);
    drag(100);
    pointer("up", 394);
    wait(100);
    const first = row().scrollLeft - 100;
    expect(first).toBeGreaterThan(20);
    wait(100);
    expect(row().scrollLeft - 100 - first).toBeLessThan(first);
    wait(5000);
    const far = row().scrollLeft;
    expect(far).toBeGreaterThan(200);
    expect(row().style.scrollSnapType).toBe("x mandatory");

    room = far + 50;
    drag(100);
    pointer("up", 394);
    wait(5000);
    expect(row().scrollLeft).toBe(room);
  });

  it("ends at a stop of the box", () => {
    stops = 240;
    render(<Row />);
    drag(150);
    expect(row().scrollLeft).toBe(150);
    now += 500;
    pointer("up", 344);
    wait(100);
    // On its way, and not there in one jump.
    expect(row().scrollLeft).toBeGreaterThan(150);
    expect(row().scrollLeft).toBeLessThan(240);
    wait(5000);
    expect(row().scrollLeft).toBe(240);
  });

  it("is held by a press, and goes on to its stop when that was no drag", () => {
    stops = 240;
    render(<Row />);
    drag(100);
    pointer("up", 394);
    wait(100);
    pointer("down", 300);
    const held = row().scrollLeft;
    wait(1000);
    expect(row().scrollLeft).toBe(held);
    pointer("up", 300);
    wait(5000);
    expect(row().scrollLeft % 240).toBe(0);
    expect(row().style.scrollSnapType).toBe("x mandatory");
  });

  it.each(["wheel", "keydown"])("leaves off gliding at a %s", (type) => {
    render(<Row />);
    drag(100);
    pointer("up", 394);
    wait(100);
    fireEvent(row(), new Event(type, { bubbles: true }));
    const left = row().scrollLeft;
    wait(1000);
    expect(row().scrollLeft).toBe(left);
    expect(row().style.scrollSnapType).toBe("x mandatory");
  });

  it("doesn't glide with reduced motion, or when it isn't to", () => {
    const { rerender } = render(<Row glide={false} />);
    drag(100);
    pointer("up", 394);
    wait(1000);
    expect(row().scrollLeft).toBe(100);
    act(() => setReducedMotion(true));
    rerender(<Row />);
    drag(100);
    pointer("up", 394);
    wait(1000);
    expect(row().scrollLeft).toBe(200);
  });

  it("leaves a click its click, and takes away the one after a drag", () => {
    render(<Row />);
    const click = () => fireEvent.click(screen.getByRole("button"), { detail: 1 });
    pointer("down", 500);
    pointer("move", 497);
    pointer("up", 497);
    click();
    expect(onClick).toHaveBeenCalledTimes(1);
    drag(100);
    pointer("up", 394);
    click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("is for a mouse alone, and not when it is switched off", () => {
    const { rerender } = render(<Row />);
    drag(100, { pointerType: "touch" });
    expect(row().scrollLeft).toBe(0);
    expect(row().style.touchAction).toBe("");
    pointer("up", 394, { pointerType: "touch" });
    rerender(<Row enabled={false} />);
    drag(100);
    expect(row().scrollLeft).toBe(0);
  });

  it("moves sideways with an upright wheel, and leaves the page its wheel at the end", () => {
    const { rerender } = render(<Row wheel />);
    const roll = (init: WheelEventInit) => fireEvent.wheel(screen.getByRole("button"), init);
    // `false` when the page doesn't get it.
    expect(roll({ deltaY: 600 })).toBe(false);
    expect(row().scrollLeft).toBe(600);
    expect(roll({ deltaY: 100, deltaMode: 1 })).toBe(false);
    expect(row().scrollLeft).toBe(1000);
    expect(roll({ deltaY: 100 })).toBe(true);
    expect(roll({ deltaY: -100, ctrlKey: true })).toBe(true);
    expect(roll({ deltaY: -100, deltaX: 4 })).toBe(true);
    expect(row().scrollLeft).toBe(1000);
    rerender(<Row />);
    expect(roll({ deltaY: -100 })).toBe(true);
  });

  it("stays where it is when an option changes in the middle", () => {
    const { rerender } = render(<Row />);
    row().scrollLeft = 300;
    drag(100);
    expect(row().scrollLeft).toBe(400);
    rerender(<Row wheel />);
    pointer("move", 384);
    wait(20);
    expect(row().scrollLeft).toBe(400);
    expect(row().style.scrollSnapType).toBe("x mandatory");
  });

  it("leaves nothing behind when it goes in the middle", () => {
    const { unmount } = render(<Row />, { wrapper: StrictMode });
    drag(100);
    const box = row();
    expect(box.scrollLeft).toBe(100);
    unmount();
    expect(box.style.scrollSnapType).toBe("x mandatory");
    wait(1000);
    expect(box.scrollLeft).toBe(100);
    expect(renderToString(<Row />)).toContain("still");
  });
});

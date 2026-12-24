import { act, cleanup, render, screen } from "@testing-library/react";
import { type ReactNode, StrictMode, useRef } from "react";
import { createPortal } from "react-dom";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import { MockResizeObserver, setReducedMotion, triggerResize } from "../../test/observers.js";
import {
  type PointerFollowOptions,
  type PointerFrame,
  type PointerRivals,
  usePointerFollow,
} from "./use-pointer-follow.js";

type Apply = Mock<(frame: PointerFrame) => void>;

function Probe({
  apply,
  name = "probe",
  children,
  ...options
}: PointerFollowOptions & { apply: Apply; name?: string; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  usePointerFollow(ref, apply, options);
  return (
    <div ref={ref} data-testid={name}>
      {children}
    </div>
  );
}

/** Where every element is, unless a test says otherwise: 200 by 100 px, from (100, 100). */
const box = new DOMRect(100, 100, 200, 100);

const probe = () => screen.getByTestId("probe");
const probeIn = (root: ParentNode) => root.querySelector("[data-testid=probe]") as HTMLElement;
const button = () => screen.getByRole("button");

/** A mouse move that starts at `target` and bubbles, as the browser sends it. */
const move = (target: EventTarget, clientX: number, clientY: number, pointerType = "mouse") =>
  target.dispatchEvent(
    new PointerEvent("pointermove", {
      bubbles: true,
      composed: true,
      clientX,
      clientY,
      pointerType,
    }),
  );

/** One frame, at the 16 ms after which Vitest's own come. */
const frame = () => vi.advanceTimersByTime(16);

/** Runs frames until the hook asks for no more, and says how many there were. */
function settle(): number {
  let frames = 0;
  while (vi.getTimerCount() > 0 && frames < 300) {
    frame();
    frames++;
  }
  return frames;
}

/** Frames at times the test chooses: Vitest's own come every 16 ms and at no other time. */
function handFrames() {
  let next: FrameRequestCallback | undefined;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    next = callback;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    next = undefined;
  });
  return (now: number) => {
    const callback = next;
    next = undefined;
    callback?.(now);
  };
}

/** The last frame `apply` was given. */
function last(apply: Apply): PointerFrame {
  const call = apply.mock.lastCall;
  if (!call) throw new Error("apply was never called");
  return call[0];
}

/** Which of an object's listeners for `type` are on now, by what was added and taken off. */
function watchListeners(target: Window | Document | Element, type: string) {
  const add = vi.spyOn(target, "addEventListener");
  const remove = vi.spyOn(target, "removeEventListener");
  const heard = (spy: typeof add | typeof remove) =>
    spy.mock.calls.filter(([name]) => name === type).map(([, listener]) => listener);
  return {
    get added() {
      return heard(add).length;
    },
    get left() {
      const gone = heard(remove);
      return new Set(heard(add).filter((listener) => !gone.includes(listener))).size;
    },
  };
}

/** Puts an element at a place inside its parent, and says whether it shows focus. */
function stubFocusable(
  el: HTMLElement,
  at = { offsetLeft: 10, offsetTop: 20, offsetWidth: 40, offsetHeight: 30 },
  visible = true,
) {
  for (const [name, value] of Object.entries(at)) {
    Object.defineProperty(el, name, { value, configurable: true });
  }
  vi.spyOn(el, "matches").mockImplementation((selector) =>
    selector === ":focus-visible" ? visible : Element.prototype.matches.call(el, selector),
  );
}

let rect: Mock<() => DOMRect>;
beforeEach(() => {
  vi.useFakeTimers();
  rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(box);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("usePointerFollow", () => {
  it("asks for nothing at rest", () => {
    const apply: Apply = vi.fn();
    expect(renderToString(<Probe apply={apply} />)).not.toContain("data-following");
    render(<Probe apply={apply} />);
    expect(vi.getTimerCount()).toBe(0);
    expect(rect).not.toHaveBeenCalled();
    expect(probe()).toHaveAttribute("data-following");
    expect(apply).not.toHaveBeenCalled();
  });

  // A pointer that was there before the hook sends no pointerenter.
  it("starts from a move alone, where the pointer is", () => {
    const apply: Apply = vi.fn();
    render(<Probe apply={apply} />);
    move(probe(), 150, 125);
    frame();
    expect(last(apply)).toMatchObject({ x: 50, y: 25 });
    expect(last(apply).presence).toBeGreaterThan(0);
    expect(last(apply).presence).toBeLessThan(1);
    expect(last(apply).box).toEqual({ left: 100, top: 100, width: 200, height: 100 });
  });

  // All the browser sends when a card is scrolled in under a mouse that doesn't move.
  it("starts from a pointerenter alone", () => {
    const apply: Apply = vi.fn();
    render(<Probe apply={apply} />);
    probe().dispatchEvent(
      new PointerEvent("pointerenter", { clientX: 150, clientY: 125, pointerType: "mouse" }),
    );
    settle();
    expect(last(apply)).toMatchObject({ x: 50, y: 25, presence: 1 });
  });

  it("settles on the pointer and stops", () => {
    const apply: Apply = vi.fn();
    render(<Probe apply={apply} />);
    move(probe(), 150, 125);
    expect(settle()).toBeLessThan(60);
    move(probe(), 260, 180);
    expect(settle()).toBeLessThan(60);
    expect(last(apply)).toMatchObject({ x: 160, y: 80, presence: 1 });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("moves the same in steps of 16 and of 7 ms", () => {
    const frameAt = handFrames();
    /** Where the light is, this many ms after the pointer went 100 px to the right. */
    const after = (ms: number, step: number) => {
      const apply: Apply = vi.fn();
      const { unmount } = render(<Probe apply={apply} />);
      let now = 1000;
      const run = (length: number) => {
        for (const end = now + length; now <= end; now += step) act(() => frameAt(now));
      };
      move(probe(), 150, 150);
      run(1120);
      move(probe(), 250, 150);
      run(ms);
      const { x } = last(apply);
      unmount();
      return x;
    };
    for (const ms of [112, 224]) {
      const slow = after(ms, 16);
      expect(slow).toBeGreaterThan(60);
      expect(slow).toBeLessThan(149.9);
      expect(Math.abs(slow - after(ms, 7))).toBeLessThan(1);
    }
  });

  it("never takes a step of more than .05 s, and takes 1/60 s for the first after a rest", () => {
    const frameAt = handFrames();
    /** Where the light is after a frame at each of these times, 100 px to the right of its rest. */
    const after = (...times: number[]) => {
      const apply: Apply = vi.fn();
      const { unmount } = render(<Probe apply={apply} />);
      move(probe(), 150, 150);
      for (let now = 1000; now < 3000; now += 16) frameAt(now);
      move(probe(), 250, 150);
      for (const now of times) frameAt(now);
      const { x } = last(apply);
      unmount();
      return x;
    };
    expect(after(9000, 11_000)).toBe(after(9000, 9050));
    expect(after(9000, 9050)).toBeGreaterThan(after(9000, 9040));
    expect(after(9000)).toBeCloseTo(after(3000), 5);
    // One step of 1/60 s: 4 of 1/240 s with a rate of 26.
    expect(after(9000)).toBeGreaterThan(55);
    expect(after(9000)).toBeLessThan(60);
  });

  it("glides to a pointer that comes back while the light is still fading", () => {
    const apply: Apply = vi.fn();
    render(<Probe apply={apply} />);
    move(probe(), 150, 125);
    settle();
    move(window, 500, 500);
    for (let i = 0; i < 4; i++) frame();
    expect(last(apply).presence).toBeGreaterThan(0.1);
    move(probe(), 250, 125);
    frame();
    expect(last(apply).x).toBeGreaterThan(50);
    expect(last(apply).x).toBeLessThan(100);
  });

  it("goes out more slowly than it comes", () => {
    const apply: Apply = vi.fn();
    render(<Probe apply={apply} />);
    const afterFive = () => {
      for (let i = 0; i < 5; i++) frame();
      return last(apply).presence;
    };
    move(probe(), 150, 125);
    const come = afterFive();
    settle();
    move(window, 500, 500);
    expect(1 - afterFive()).toBeLessThan(come - 0.05);
  });

  it("lets go when the pointer leaves the box", () => {
    const moves = watchListeners(window, "pointermove");
    const apply: Apply = vi.fn();
    render(<Probe apply={apply} />);
    expect(moves.left).toBe(0);
    move(probe(), 150, 125);
    expect(moves.left).toBe(1);
    settle();
    move(window, 500, 500);
    settle();
    expect(last(apply)).toMatchObject({ x: 50, y: 25, presence: 0 });
    expect(moves.left).toBe(0);
  });

  it("lets go when the pointer leaves the window", () => {
    const apply: Apply = vi.fn();
    render(<Probe apply={apply} />);
    move(probe(), 150, 125);
    settle();
    const out = (relatedTarget: EventTarget | null, pointerType = "mouse") =>
      document.dispatchEvent(
        new PointerEvent("pointerout", { bubbles: true, relatedTarget, pointerType }),
      );
    out(document.body);
    expect(vi.getTimerCount()).toBe(0);
    // A finger that is lifted says nothing about the mouse.
    out(null, "touch");
    expect(vi.getTimerCount()).toBe(0);
    out(null);
    settle();
    expect(last(apply).presence).toBe(0);
  });

  it("keeps following over something inside that sticks out", () => {
    const apply: Apply = vi.fn();
    render(
      <Probe apply={apply}>
        <button type="button">Send</button>
      </Probe>,
    );
    move(probe(), 150, 125);
    move(button(), 320, 125);
    settle();
    expect(last(apply)).toMatchObject({ x: 220, y: 25, presence: 1 });
  });

  describe("when something above it changes size, which no scroll reports", () => {
    /** Follows at (150, 125), then has the box 50 px further down. */
    const renderShifted = () => {
      const apply: Apply = vi.fn();
      render(<Probe apply={apply} />);
      move(probe(), 150, 125);
      settle();
      rect.mockReturnValue(new DOMRect(100, 150, 200, 100));
      vi.advanceTimersByTime(260);
      return apply;
    };

    it("finds its new place on the next move", () => {
      const apply = renderShifted();
      move(probe(), 150, 200);
      settle();
      expect(last(apply)).toMatchObject({ x: 50, y: 50, presence: 1 });
    });

    it("lets go of a pointer that is no longer over it", () => {
      const apply = renderShifted();
      move(document.body, 150, 125);
      settle();
      expect(last(apply).presence).toBe(0);
    });

    // An effect that turns the element itself: the box is smaller then, and the edge leans away.
    it("doesn't take its own turning for a new place", () => {
      const apply: Apply = vi.fn();
      render(<Probe apply={apply} />);
      const el = probe();
      el.style.transform = "rotateX(6deg)";
      move(el, 150, 101);
      settle();
      const turned = (top: number) =>
        rect.mockImplementation(function (this: HTMLElement) {
          return this === el ? new DOMRect(102, top, 196, 94) : box;
        } as () => DOMRect);
      turned(103);
      vi.advanceTimersByTime(260);
      move(document.body, 150, 101);
      settle();
      expect(last(apply)).toMatchObject({ x: 50, y: 1, presence: 1 });
      // Layout has moved it as well.
      Object.defineProperty(el, "offsetTop", { value: 50 });
      turned(153);
      vi.advanceTimersByTime(260);
      move(document.body, 150, 101);
      settle();
      expect(last(apply).presence).toBe(0);
    });
  });

  it("lets go when the page scrolls it away from under the pointer", () => {
    const apply: Apply = vi.fn();
    render(<Probe apply={apply} />);
    move(probe(), 150, 125);
    settle();
    rect.mockReturnValue(new DOMRect(100, 900, 200, 100));
    window.dispatchEvent(new Event("scroll"));
    settle();
    expect(last(apply).presence).toBe(0);
  });

  it("stays on over something inside that sticks out when the page scrolls", () => {
    const apply: Apply = vi.fn();
    render(
      <Probe apply={apply}>
        <button type="button">Send</button>
      </Probe>,
    );
    const under = vi.fn(() => button());
    Object.defineProperty(document, "elementFromPoint", { value: under, configurable: true });
    move(probe(), 150, 125);
    move(button(), 320, 125);
    settle();
    rect.mockReturnValue(new DOMRect(100, 80, 200, 100));
    window.dispatchEvent(new Event("scroll"));
    settle();
    Reflect.deleteProperty(document, "elementFromPoint");
    expect(under).toHaveBeenCalledWith(320, 125);
    expect(last(apply)).toMatchObject({ x: 220, y: 45, presence: 1 });
  });

  it("goes on under a still pointer when the page scrolls a little", () => {
    const apply: Apply = vi.fn();
    render(<Probe apply={apply} />);
    move(probe(), 150, 125);
    settle();
    rect.mockReturnValue(new DOMRect(100, 80, 200, 100));
    window.dispatchEvent(new Event("scroll"));
    settle();
    expect(last(apply)).toMatchObject({ x: 50, y: 45, presence: 1 });
  });

  it("answers within reach, and not beyond", () => {
    const apply: Apply = vi.fn();
    render(<Probe apply={apply} reach={32} />);
    move(window, 340, 150);
    expect(vi.getTimerCount()).toBe(0);
    move(window, 330, 150);
    settle();
    expect(last(apply)).toMatchObject({ x: 230, y: 50, presence: 1 });
    move(window, 340, 150);
    settle();
    expect(last(apply).presence).toBe(0);
  });

  it("looks four times a second at most where it is, while the pointer moves out of reach", () => {
    render(<Probe apply={vi.fn()} reach={32} />);
    move(window, 500, 500);
    const reads = () => rect.mock.contexts.filter((on) => (on as unknown) === probe()).length;
    expect(reads()).toBe(1);
    for (let i = 0; i < 10; i++) {
      vi.advanceTimersByTime(20);
      move(window, 500 + i, 500);
    }
    expect(reads()).toBe(1);
    vi.advanceTimersByTime(60);
    move(window, 520, 500);
    expect(reads()).toBe(2);
  });

  it("ignores touch, and follows a pen", () => {
    const apply: Apply = vi.fn();
    render(<Probe apply={apply} />);
    move(probe(), 150, 125, "touch");
    expect(vi.getTimerCount()).toBe(0);
    move(probe(), 150, 125, "pen");
    settle();
    expect(last(apply).presence).toBe(1);
  });

  describe("with rivals", () => {
    /** Two elements that share a light, 40 px apart: 100 to 300 px, and 340 to 540. */
    function renderTwo() {
      const rivals: PointerRivals = new Map();
      const first: Apply = vi.fn();
      const second: Apply = vi.fn();
      rect.mockImplementation(function (this: HTMLElement) {
        return new DOMRect(this.dataset.testid === "second" ? 340 : 100, 100, 200, 100);
      } as () => DOMRect);
      const { unmount } = render(
        <>
          <Probe name="first" apply={first} reach={32} rivals={rivals} />
          <Probe name="second" apply={second} reach={32} rivals={rivals} />
        </>,
      );
      /** The presence of both, once a move to `x` has settled. */
      const at = (x: number, target: EventTarget = window) => {
        move(target, x, 150);
        settle();
        return [first, second].map((apply) => apply.mock.lastCall?.[0].presence ?? 0);
      };
      return { at, rivals, unmount };
    }

    it("only the nearest follows, and in a tie the one that has the light keeps it", () => {
      const { at, rivals, unmount } = renderTwo();
      expect(at(310)).toEqual([1, 0]);
      expect(at(320)).toEqual([1, 0]);
      expect(at(330)).toEqual([0, 1]);
      expect(at(320)).toEqual([0, 1]);
      expect(at(900)).toEqual([0, 0]);
      unmount();
      expect(rivals.size).toBe(0);
    });

    it("one of them follows in a tie that nobody holds yet", () => {
      expect(renderTwo().at(320)).toEqual([0, 1]);
    });

    it("the one under the pointer follows, not one that it covers", () => {
      const { at } = renderTwo();
      rect.mockReturnValue(box);
      for (const name of ["first", "second", "first"]) {
        const over = screen.getByTestId(name);
        expect(at(150, over)).toEqual(name === "first" ? [1, 0] : [0, 1]);
      }
    });

    // The first element hears the move before the second has been measured.
    it("knows the nearest from the first move on", () => {
      expect(renderTwo().at(330)).toEqual([0, 1]);
    });

    it("knows the nearest after a scroll", () => {
      const { at } = renderTwo();
      expect(at(310)).toEqual([1, 0]);
      // They change places.
      rect.mockImplementation(function (this: HTMLElement) {
        return new DOMRect(this.dataset.testid === "second" ? 100 : 340, 100, 200, 100);
      } as () => DOMRect);
      window.dispatchEvent(new Event("scroll"));
      expect(at(310)).toEqual([0, 1]);
    });
  });

  it('stays where it is on "hold", and lets go on "release"', () => {
    const apply: Apply = vi.fn();
    const answer = vi.fn<() => "follow" | "hold" | "release">(() => "follow");
    render(<Probe apply={apply} answer={answer} />);
    move(probe(), 150, 125);
    settle();
    answer.mockReturnValue("hold");
    move(probe(), 250, 175);
    expect(vi.getTimerCount()).toBe(0);
    expect(last(apply)).toMatchObject({ x: 50, y: 25, presence: 1 });
    answer.mockReturnValue("release");
    move(probe(), 250, 175);
    settle();
    expect(last(apply)).toMatchObject({ x: 50, y: 25, presence: 0 });
  });

  // Any panel on the page that scrolls by itself has the box read again.
  it('stays where it is on "hold" when something scrolls', () => {
    const apply: Apply = vi.fn();
    const answer = vi.fn<() => "follow" | "hold">(() => "follow");
    render(<Probe apply={apply} answer={answer} direct />);
    move(probe(), 150, 125);
    settle();
    answer.mockReturnValue("hold");
    move(probe(), 250, 175);
    window.dispatchEvent(new Event("scroll"));
    settle();
    expect(last(apply)).toMatchObject({ x: 50, y: 25, presence: 1 });
  });

  it("has no lag with direct", () => {
    const apply: Apply = vi.fn();
    const { rerender } = render(<Probe apply={apply} direct />);
    const second = () => {
      move(probe(), 150, 125);
      settle();
      move(probe(), 250, 175);
      frame();
      return last(apply);
    };
    expect(second()).toMatchObject({ x: 150, y: 75 });
    settle();
    rerender(<Probe apply={apply} />);
    expect(second().x).toBeLessThan(149);
  });

  it("goes past both ends with less damping, and not without", () => {
    const highest = (damping?: number) => {
      const apply: Apply = vi.fn();
      const { unmount } = render(<Probe apply={apply} damping={damping} />);
      move(probe(), 150, 125);
      settle();
      unmount();
      return Math.max(...apply.mock.calls.map(([{ presence }]) => presence));
    };
    expect(highest()).toBeLessThanOrEqual(1);
    expect(highest(0.45)).toBeGreaterThan(1.1);
  });

  describe("with focus", () => {
    const renderButton = (options: PointerFollowOptions = { focus: true }) => {
      const apply: Apply = vi.fn();
      render(
        <>
          <Probe apply={apply} {...options}>
            <button type="button">Send</button>
          </Probe>
          <a href="#next">Next</a>
        </>,
      );
      stubFocusable(button());
      // A border, which the button's own offsets leave out.
      Object.defineProperties(probe(), { clientLeft: { value: 2 }, clientTop: { value: 3 } });
      return apply;
    };

    it("goes to what has the focus, and out with it", () => {
      const apply = renderButton();
      button().focus();
      settle();
      expect(last(apply)).toMatchObject({ x: 32, y: 38, presence: 1 });
      screen.getByRole("link").focus();
      settle();
      expect(last(apply).presence).toBe(0);
    });

    /** A field at (10, 20), 40 by 30 px, that has the focus and the light. */
    const renderField = () => {
      const apply: Apply = vi.fn();
      render(<Probe apply={apply} focus />);
      // Not React's, so that a test can take it away.
      const field = document.createElement("input");
      probe().append(field);
      stubFocusable(field);
      field.focus();
      settle();
      expect(last(apply)).toMatchObject({ x: 30, y: 35, presence: 1 });
      return { apply, field };
    };

    /** A field at (10, 20) and a button at (10, 60), of 40 by 30 px, both inside. */
    const renderForm = (buttonShowsFocus: boolean) => {
      const apply: Apply = vi.fn();
      render(
        <Probe apply={apply} focus>
          <input aria-label="Email" />
          <button type="button">Send</button>
        </Probe>,
      );
      const field = screen.getByRole("textbox");
      stubFocusable(field);
      const at = { offsetLeft: 10, offsetTop: 60, offsetWidth: 40, offsetHeight: 30 };
      stubFocusable(button(), at, buttonShowsFocus);
      field.focus();
      settle();
      expect(last(apply)).toMatchObject({ x: 30, y: 35, presence: 1 });
      apply.mockClear();
      button().focus();
      return apply;
    };

    // A finger on a phone: no pointer that counts will say that the field is left.
    it("goes out when a tap takes the focus to a button inside that doesn't show it", () => {
      const apply = renderForm(false);
      settle();
      expect(last(apply).presence).toBe(0);
    });

    it("glides from one thing with visible focus to the next, without going out", () => {
      const apply = renderForm(true);
      frame();
      expect(last(apply).y).toBeGreaterThan(35);
      expect(last(apply).y).toBeLessThan(74);
      settle();
      expect(last(apply)).toMatchObject({ x: 30, y: 75, presence: 1 });
      for (const [{ presence }] of apply.mock.calls) expect(presence).toBe(1);
    });

    it("counts what a panel around it has scrolled, unless it is placed from further out", () => {
      const apply: Apply = vi.fn();
      render(
        <Probe apply={apply} focus>
          <div data-testid="panel">
            <button type="button">Send</button>
          </div>
        </Probe>,
      );
      screen.getByTestId("panel").scrollTop = 15;
      screen.getByTestId("panel").scrollLeft = 5;
      stubFocusable(button());
      button().focus();
      settle();
      expect(last(apply)).toMatchObject({ x: 25, y: 20, presence: 1 });
      button().style.position = "absolute";
      window.dispatchEvent(new Event("scroll"));
      settle();
      expect(last(apply)).toMatchObject({ x: 30, y: 35, presence: 1 });
      // Placed from the panel itself, it scrolls with it.
      Object.defineProperty(button(), "offsetParent", { value: screen.getByTestId("panel") });
      window.dispatchEvent(new Event("scroll"));
      settle();
      expect(last(apply)).toMatchObject({ x: 25, y: 20, presence: 1 });
    });

    // Firefox and Safari send no focusout when they take the focused element away.
    it("goes out when what has the focus is taken away without a word", async () => {
      const { apply, field } = renderField();
      field.addEventListener("focusout", (event) => event.stopPropagation(), { capture: true });
      field.remove();
      await Promise.resolve();
      settle();
      expect(last(apply).presence).toBe(0);
    });

    it("follows what has the focus when something above it appears", async () => {
      const { apply, field } = renderField();
      Object.defineProperty(field, "offsetTop", { value: 60, configurable: true });
      const error = document.createTextNode("Enter an address");
      probe().prepend(error);
      await Promise.resolve();
      settle();
      expect(last(apply)).toMatchObject({ x: 30, y: 75, presence: 1 });
      Object.defineProperty(field, "offsetTop", { value: 80, configurable: true });
      error.data = "Enter a full address, with a street and a town";
      await Promise.resolve();
      settle();
      expect(last(apply)).toMatchObject({ x: 30, y: 95, presence: 1 });
      Object.defineProperty(field, "offsetTop", { value: 90, configurable: true });
      triggerResize(probe());
      settle();
      expect(last(apply)).toMatchObject({ x: 30, y: 105, presence: 1 });
      // One that was there all the time, and is shown by a class.
      Object.defineProperty(field, "offsetTop", { value: 120, configurable: true });
      field.className = "invalid";
      await Promise.resolve();
      settle();
      expect(last(apply)).toMatchObject({ x: 30, y: 135, presence: 1 });
    });

    it("watches nothing once the focus has gone, or the component", () => {
      const { field } = renderField();
      expect(MockResizeObserver.instances.size).toBe(1);
      move(probe(), 150, 125);
      expect(MockResizeObserver.instances.size).toBe(0);
      move(document.body, 500, 500);
      expect(MockResizeObserver.instances.size).toBe(1);
      field.blur();
      expect(MockResizeObserver.instances.size).toBe(0);
      field.focus();
      expect(MockResizeObserver.instances.size).toBe(1);
      cleanup();
      expect(MockResizeObserver.instances.size).toBe(0);
    });

    it("lights the middle of an element that has the focus itself", () => {
      const apply: Apply = vi.fn();
      render(<Probe apply={apply} focus />);
      const el = probe();
      el.tabIndex = 0;
      // The middle of the border box, so its own border doesn't count.
      Object.defineProperties(el, { clientLeft: { value: 2 }, clientTop: { value: 3 } });
      stubFocusable(el, { offsetLeft: 7, offsetTop: 9, offsetWidth: 200, offsetHeight: 100 });
      el.focus();
      settle();
      expect(last(apply)).toMatchObject({ x: 100, y: 50, presence: 1 });
    });

    it("takes no notice of focus unless it is asked to", () => {
      const apply = renderButton({});
      button().focus();
      settle();
      expect(apply).not.toHaveBeenCalled();
    });

    it("finds focus from before it was attached", () => {
      const apply: Apply = vi.fn();
      const focusFirst = (el: HTMLButtonElement | null) => {
        if (!el) return;
        stubFocusable(el);
        el.focus();
      };
      render(
        <Probe apply={apply} focus>
          <button type="button" ref={focusFirst}>
            Send
          </button>
        </Probe>,
      );
      settle();
      expect(last(apply)).toMatchObject({ x: 30, y: 35, presence: 1 });
    });

    it("goes back to the focus when the pointer leaves", () => {
      const apply = renderButton();
      button().focus();
      settle();
      move(probe(), 250, 175);
      settle();
      expect(last(apply)).toMatchObject({ x: 150, y: 75, presence: 1 });
      apply.mockClear();
      move(window, 500, 500);
      settle();
      expect(last(apply)).toMatchObject({ x: 32, y: 38 });
      for (const [{ presence }] of apply.mock.calls) expect(presence).toBe(1);
    });
  });

  it("follows in the document it was drawn into, through a portal", () => {
    const inner = document.body.appendChild(document.createElement("iframe")).contentDocument;
    if (!inner?.defaultView) throw new Error("The frame has no document");
    const apply: Apply = vi.fn();
    render(createPortal(<Probe apply={apply} />, inner.body));
    const el = probeIn(inner);
    vi.spyOn(el, "getBoundingClientRect").mockReturnValue(box);
    move(el, 150, 125);
    settle();
    expect(last(apply).presence).toBe(1);
    move(inner.defaultView, 500, 500);
    settle();
    expect(last(apply).presence).toBe(0);
    inner.defaultView.frameElement?.remove();
  });

  it("finds the focus in a shadow root", () => {
    const host = document.body.appendChild(document.createElement("div"));
    const shadow = host.attachShadow({ mode: "open" });
    const apply: Apply = vi.fn();
    render(
      createPortal(
        <Probe apply={apply} focus>
          <button type="button">Send</button>
        </Probe>,
        shadow as unknown as Element,
      ),
    );
    const inner = shadow.querySelector("button") as HTMLButtonElement;
    stubFocusable(inner);
    inner.focus();
    settle();
    expect(last(apply)).toMatchObject({ x: 30, y: 35, presence: 1 });
    // Seen from outside the root, every move is over the host.
    move(probeIn(shadow), 150, 125);
    move(inner, 320, 125);
    settle();
    expect(last(apply)).toMatchObject({ x: 220, y: 25, presence: 1 });
    host.remove();
  });

  it("does nothing under reduced motion", () => {
    setReducedMotion(true);
    const apply: Apply = vi.fn();
    render(<Probe apply={apply} />);
    expect(probe()).not.toHaveAttribute("data-following");
    move(probe(), 150, 125);
    expect(vi.getTimerCount()).toBe(0);
    expect(apply).not.toHaveBeenCalled();
  });

  it("lets go at once when reduced motion is turned on", () => {
    const apply: Apply = vi.fn();
    render(<Probe apply={apply} />);
    move(probe(), 150, 125);
    settle();
    apply.mockClear();
    act(() => setReducedMotion(true));
    expect(apply.mock.calls.map(([{ presence }]) => presence)).toEqual([0]);
    expect(probe()).not.toHaveAttribute("data-following");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("leaves nothing", () => {
    const types = ["pointermove", "pointerenter", "pointerout", "scroll", "resize"];
    const kept = [window, document].flatMap((on) => types.map((type) => watchListeners(on, type)));
    const apply: Apply = vi.fn();
    const { unmount } = render(<Probe apply={apply} />, { wrapper: StrictMode });
    move(probe(), 150, 125);
    frame();
    const el = probe();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    expect(last(apply).presence).toBe(0);
    expect(el).not.toHaveAttribute("data-following");
    expect(kept.map(({ left }) => left)).toEqual(kept.map(() => 0));
    apply.mockClear();
    move(el, 150, 125);
    window.dispatchEvent(new Event("scroll"));
    expect(vi.getTimerCount()).toBe(0);
  });

  it("leaves no listener on an element that stays when reduced motion is turned on", () => {
    const apply: Apply = vi.fn();
    render(
      <Probe apply={apply} focus>
        <button type="button">Send</button>
      </Probe>,
    );
    const remove = vi.spyOn(probe(), "removeEventListener");
    const add = vi.spyOn(probe(), "addEventListener");
    act(() => setReducedMotion(true));
    act(() => setReducedMotion(false));
    act(() => setReducedMotion(true));
    const types = add.mock.calls.map(([type]) => type).sort();
    expect(types).toEqual(["focusin", "focusout", "pointerenter", "pointermove"]);
    for (const [type, listener] of add.mock.calls) {
      expect(remove.mock.calls.some(([t, l]) => t === type && l === listener)).toBe(true);
    }
  });

  it("asks for no more frames when apply takes the component away", () => {
    const apply: Apply = vi.fn();
    const { unmount } = render(<Probe apply={apply} />);
    apply.mockImplementationOnce(() => unmount());
    move(probe(), 150, 125);
    frame();
    expect(vi.getTimerCount()).toBe(0);
    // The frame, and the one that puts everything at rest.
    expect(apply).toHaveBeenCalledTimes(2);
  });

  it("uses a changed apply on the next frame, without attaching again", () => {
    const resize = watchListeners(window, "resize");
    const first: Apply = vi.fn();
    const second: Apply = vi.fn();
    const { rerender } = render(<Probe apply={first} />);
    move(probe(), 150, 125);
    frame();
    rerender(<Probe apply={second} />);
    expect(first).toHaveBeenCalledTimes(1);
    frame();
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
    expect(resize.added).toBe(1);
  });
});

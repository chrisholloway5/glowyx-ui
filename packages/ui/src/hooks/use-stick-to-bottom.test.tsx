import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MockResizeObserver, setReducedMotion, triggerResize } from "../../test/observers.js";
import {
  type UseStickToBottomOptions,
  type UseStickToBottomReturn,
  useStickToBottom,
} from "./use-stick-to-bottom.js";

/** jsdom lays nothing out. This is a box of 200px on a content of 1000. */
let room = 200;
let height = 1000;
let api: UseStickToBottomReturn;

const max = () => Math.max(0, height - room);
let place = 0;

function measure(element: HTMLElement) {
  Object.defineProperties(element, {
    clientHeight: { configurable: true, get: () => room },
    scrollHeight: { configurable: true, get: () => Math.max(room, height) },
    scrollTop: {
      configurable: true,
      get: () => place,
      set: (to: number) => {
        place = Math.min(max(), Math.max(0, to));
      },
    },
  });
}

function Log({ shown = true, ...options }: UseStickToBottomOptions & { shown?: boolean }) {
  api = useStickToBottom(options);
  const { viewportRef, contentRef, atEnd, following } = api;
  const measured = useRef<HTMLElement | null>(null);
  return (
    <>
      {shown && (
        <div
          data-testid="viewport"
          ref={(element) => {
            if (element && measured.current !== element) measure(element);
            measured.current = element;
            viewportRef(element);
          }}
        >
          <div ref={contentRef} data-testid="content">
            <p>A line of the log</p>
            <pre data-testid="inner" style={{ overflowY: "auto" }}>
              Code
            </pre>
          </div>
        </div>
      )}
      <output>{`${atEnd ? "at end" : "away"}, ${following ? "following" : "free"}`}</output>
    </>
  );
}

const viewport = () => screen.getByTestId("viewport");
const said = () => screen.getByRole("status").textContent;
const grow = (by: number) => {
  height += by;
  act(() => triggerResize(screen.getByTestId("content")));
};
/** The browser scrolls, and says so. */
const scrollBy = (by: number) => {
  viewport().scrollTop += by;
  fireEvent.scroll(viewport());
};
const wheel = (deltaY: number, more: Partial<WheelEventInit> = {}, target = viewport()) =>
  fireEvent.wheel(target, { deltaY, ...more });

beforeEach(() => {
  room = 200;
  height = 1000;
  place = 0;
  document.getSelection()?.removeAllRanges();
});

describe("useStickToBottom", () => {
  it("opens at the end and stays there while it grows, in StrictMode too", () => {
    render(<Log />, { wrapper: StrictMode });
    expect(place).toBe(800);
    expect(said()).toBe("at end, following");
    grow(300);
    expect(place).toBe(1100);
    // What it did itself isn't taken for the reader.
    fireEvent.scroll(viewport());
    expect(said()).toBe("at end, following");
  });

  it("lets go at a wheel upwards, before the browser has scrolled", () => {
    render(<Log />);
    wheel(-20);
    expect(said()).toBe("at end, free");
    grow(20);
    expect(place).toBe(800);
    scrollBy(-20);
    grow(100);
    expect(place).toBe(780);
    expect(said()).toBe("away, free");
  });

  it("isn't taken in by the message of its own last scroll", () => {
    render(<Log />);
    grow(100);
    wheel(-20);
    fireEvent.scroll(viewport());
    expect(said()).toBe("at end, free");
  });

  it("holds on at a wheel downwards, a pinch, and one that scrolls a box inside", () => {
    render(<Log />);
    const inner = screen.getByTestId("inner");
    wheel(20);
    wheel(-20, { ctrlKey: true });
    inner.scrollTop = 40;
    wheel(-20, {}, inner);
    expect(said()).toBe("at end, following");
    inner.scrollTop = 0;
    wheel(-20, {}, inner);
    expect(said()).toBe("at end, free");
  });

  it("holds on at a wheel when there is nowhere to go", () => {
    height = 100;
    render(<Log />);
    wheel(-20);
    grow(900);
    expect(place).toBe(800);
  });

  it("follows again when the reader is back near the end", () => {
    render(<Log threshold={60} />);
    wheel(-300);
    scrollBy(-300);
    expect(said()).toBe("away, free");
    scrollBy(200);
    expect(said()).toBe("away, free");
    scrollBy(45);
    expect(said()).toBe("at end, following");
    grow(10);
    expect(place).toBe(810);
  });

  it("lets go for a finger, a key and a scrollbar while the content grows", () => {
    render(<Log />);
    const finger = (clientY: number) => ({ touches: [{ clientY }] });
    fireEvent.touchStart(viewport(), finger(100));
    fireEvent.touchMove(viewport(), finger(102));
    expect(said()).toBe("at end, following");
    fireEvent.touchMove(viewport(), finger(110));
    expect(said()).toBe("at end, free");
    scrollBy(-10);

    // The size changes in the same frame, so the browser alone could have moved it.
    const moveWhileItGrows = () => {
      height += 10;
      scrollBy(-100);
    };
    for (const act of [
      () => fireEvent.keyDown(document.body, { key: "PageUp" }),
      () => fireEvent(document.body, pointer("pointerdown", 1)),
    ]) {
      scrollBy(2000);
      expect(said()).toBe("at end, following");
      moveWhileItGrows();
      expect(said()).toBe("away, following");
      scrollBy(2000);
      act();
      moveWhileItGrows();
      expect(said()).toBe("away, free");
      vi.spyOn(performance, "now").mockReturnValue(performance.now() + 10_000);
    }
    // Chrome doesn't say when a scrollbar is let go. The next move without a button does.
    fireEvent(document.body, pointer("pointermove", 0));
    scrollBy(2000);
    moveWhileItGrows();
    expect(said()).toBe("away, following");
    vi.restoreAllMocks();
  });

  it("lets go when something else takes the reader up, such as a search in the page", () => {
    render(<Log />);
    scrollBy(-400);
    expect(said()).toBe("away, free");
  });

  it("isn't misled by content that gets smaller, or by the spring at the end on iOS", () => {
    render(<Log />);
    height = 700;
    scrollBy(-300);
    expect(place).toBe(500);
    expect(said()).toBe("at end, following");
    Object.defineProperty(viewport(), "scrollTop", { configurable: true, value: 540 });
    fireEvent.scroll(viewport());
    Object.defineProperty(viewport(), "scrollTop", { configurable: true, value: 510 });
    fireEvent.scroll(viewport());
    expect(said()).toBe("at end, following");
  });

  it("keeps the end when the viewport gets smaller, as above a phone's keyboard", () => {
    render(<Log />);
    room = 80;
    act(() => triggerResize(viewport()));
    expect(place).toBe(920);
    expect(said()).toBe("at end, following");
  });

  it("follows again when everything fits, and keeps the place in a closed tab", () => {
    render(<Log />);
    wheel(-300);
    scrollBy(-300);
    room = 0;
    act(() => triggerResize(viewport()));
    room = 200;
    act(() => triggerResize(viewport()));
    expect(place).toBe(500);
    expect(said()).toBe("away, free");
    height = 50;
    place = 0;
    grow(0);
    expect(said()).toBe("at end, following");
  });

  it("holds still while a text in it is selected, and lets go when the end has gone", () => {
    render(<Log />);
    const select = () => act(() => document.getSelection()?.selectAllChildren(viewport()));
    const unselect = () => {
      document.getSelection()?.removeAllRanges();
      fireEvent(document, new Event("selectionchange"));
    };
    select();
    grow(20);
    expect(place).toBe(800);
    expect(said()).toBe("at end, following");
    unselect();
    expect(place).toBe(820);
    select();
    grow(400);
    expect(place).toBe(820);
    expect(said()).toBe("away, free");
    unselect();
    expect(place).toBe(820);
  });

  it("goes to the end on demand and follows again, at once with reduced motion", () => {
    render(<Log />);
    const { scrollToEnd } = api;
    const scrollTo = vi.fn(({ top }: ScrollToOptions) => {
      viewport().scrollTop = top ?? 0;
    });
    viewport().scrollTo = scrollTo as unknown as typeof window.scrollTo;
    wheel(-300);
    scrollBy(-300);
    act(() => scrollToEnd());
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 1000, behavior: "smooth" });
    expect(said()).toBe("at end, following");
    act(() => scrollToEnd({ behavior: "instant" }));
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 1000, behavior: "instant" });
    act(() => setReducedMotion(true));
    act(() => scrollToEnd());
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 1000, behavior: "instant" });
    expect(api.scrollToEnd).toBe(scrollToEnd);
    act(() => setReducedMotion(false));
  });

  it("never moves the view while it isn't enabled, and follows from then on if it is at the end", () => {
    const { rerender } = render(<Log enabled={false} />);
    expect(place).toBe(0);
    expect(said()).toBe("away, free");
    rerender(<Log enabled />);
    expect(place).toBe(0);
    rerender(<Log enabled={false} />);
    scrollBy(2000);
    expect(said()).toBe("at end, free");
    // The first line comes in the render that turns it on.
    height += 200;
    rerender(<Log enabled />);
    expect(place).toBe(1000);
    expect(said()).toBe("at end, following");
  });

  it("takes its observer and its listeners away, and finds a viewport that comes later", () => {
    const { rerender, unmount } = render(<Log shown={false} />);
    rerender(<Log />);
    const element = viewport();
    act(() => triggerResize(element));
    expect(place).toBe(800);
    const watched = () =>
      [...MockResizeObserver.instances].filter((one) => one.elements.has(element)).length;
    expect(watched()).toBe(1);
    unmount();
    expect(watched()).toBe(0);
    place = 0;
    fireEvent.scroll(element);
    fireEvent(document, new Event("selectionchange"));
    expect(place).toBe(0);
  });

  it("is at the end on a server", () => {
    expect(renderToString(<Log />)).toContain("at end, following");
    expect(renderToString(<Log enabled={false} />)).toContain("at end, free");
  });
});

/** jsdom has no PointerEvent with buttons. */
function pointer(type: string, buttons: number) {
  return Object.assign(new MouseEvent(type, { bubbles: true, buttons }), { pointerType: "mouse" });
}

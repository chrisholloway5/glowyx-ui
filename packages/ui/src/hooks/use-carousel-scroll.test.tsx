import { act, render, screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setReducedMotion, triggerResize } from "../../test/observers.js";
import {
  type UseCarouselScrollOptions,
  type UseCarouselScrollReturn,
  useCarouselScroll,
} from "./use-carousel-scroll.js";

/** What jsdom doesn't work out: a view this wide, with slides this wide in it. */
let room = 300;
let size = 300;
let isTurned = false;

let scroll: UseCarouselScrollReturn;
const scrollTo = vi.fn();

interface RowProps extends Partial<Omit<UseCarouselScrollOptions, "ref">> {
  names?: readonly string[];
  /** Keeps the number it has, whatever it is told. */
  isHeld?: boolean;
}

function Row({ names = ["a", "b", "c", "d", "e"], isHeld, index = 0, ...options }: RowProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(index);
  scroll = useCarouselScroll({
    ref,
    axis: "x",
    align: "start",
    perMove: 1,
    ...options,
    index: isHeld ? index : own,
    onIndexChange(next) {
      options.onIndexChange?.(next);
      setOwn(next);
    },
  });
  return (
    <>
      <div ref={ref} data-testid="row" style={{ direction: isTurned ? "rtl" : "ltr" }}>
        {names.map((name) => (
          <div key={name}>{name}</div>
        ))}
      </div>
      <button type="button" onClick={() => setOwn(4)}>
        The last
      </button>
    </>
  );
}

const row = () => screen.getByTestId("row");
const at = () => row().scrollLeft;

/** As the browser does it while something moves: one step, and it says so. */
function moveTo(place: number) {
  Object.defineProperty(row(), "scrollLeft", { value: place, configurable: true, writable: true });
  act(() => row().dispatchEvent(new Event("scroll")));
}
const end = () => act(() => row().dispatchEvent(new Event("scrollend")));
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
  [room, size, isTurned] = [300, 300, false];
  const count = (row: Element) => row.children.length;
  const isRow = (element: HTMLElement) => element.dataset.testid === "row";
  const placeOf = (slide: HTMLElement) => [...(slide.parentElement?.children ?? [])].indexOf(slide);
  const sizes = {
    clientWidth: (element: HTMLElement) => (isRow(element) ? room : size),
    scrollWidth: (element: HTMLElement) => Math.max(room, count(element) * size),
    offsetWidth: () => size,
    offsetLeft: (slide: HTMLElement) =>
      isTurned ? room - (placeOf(slide) + 1) * size : placeOf(slide) * size,
  };
  for (const [name, read] of Object.entries(sizes)) {
    Object.defineProperty(HTMLElement.prototype, name, {
      configurable: true,
      get(this: HTMLElement) {
        return read(this);
      },
    });
  }
  scrollTo.mockReset().mockImplementation(function (
    this: HTMLElement,
    { left = 0, behavior }: ScrollToOptions,
  ) {
    // The way there is the test's own.
    if (behavior === "instant") {
      Object.defineProperty(this, "scrollLeft", {
        value: left,
        configurable: true,
        writable: true,
      });
    }
  });
  HTMLElement.prototype.scrollTo = scrollTo;
});

afterEach(() => {
  vi.useRealTimers();
  setReducedMotion(false);
  for (const name of ["clientWidth", "scrollWidth", "offsetWidth", "offsetLeft", "scrollTo"]) {
    Reflect.deleteProperty(HTMLElement.prototype, name);
  }
});

describe("useCarouselScroll", () => {
  it("reads where the row stops, and whether one slide fills it", () => {
    const { rerender } = render(<Row />);
    expect(scroll.reading).toEqual({ stops: [0, 1, 2, 3, 4], isAlone: true });
    size = 100;
    act(() => triggerResize(row()));
    expect(scroll.reading).toEqual({ stops: [0, 1, 2], isAlone: false });
    rerender(<Row names={["a", "b"]} />);
    act(() => triggerResize(row()));
    expect(scroll.reading).toEqual({ stops: [0], isAlone: false });
  });

  it("begins at its slide, at once", () => {
    render(<Row index={3} />);
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ left: 900, behavior: "instant" });
    expect(scroll.settled).toBe(3);
  });

  it("glides to another number, and calls none on the way", () => {
    const onIndexChange = vi.fn();
    render(<Row onIndexChange={onIndexChange} />);
    act(() => screen.getByRole("button").click());
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 1200, behavior: "smooth" });
    // Or Safari would stop at the next one.
    expect(row().style.scrollSnapType).toBe("none");
    for (const place of [200, 500, 900, 1200]) {
      moveTo(place);
      pass(100);
    }
    expect(scroll.settled).toBe(0);
    // It has been quiet for long enough, in case the browser doesn't say when it is over.
    pass(20);
    expect(scroll.settled).toBe(4);
    expect(row().style.scrollSnapType).toBe("");
    expect(onIndexChange).not.toHaveBeenCalled();
  });

  it("is patient with a browser that stands still on the way, or doesn't even begin", () => {
    const onIndexChange = vi.fn();
    render(<Row onIndexChange={onIndexChange} />);
    act(() => scroll.bring(1));
    moveTo(60);
    pass(900);
    moveTo(300);
    pass(120);
    expect(scroll.settled).toBe(1);
    act(() => scroll.bring(2));
    pass(1000);
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 600, behavior: "instant" });
    expect(scroll.settled).toBe(2);
    expect(onIndexChange).not.toHaveBeenCalled();
  });

  it("is over when the browser says so, and not before", () => {
    render(<Row />);
    act(() => screen.getByRole("button").click());
    moveTo(300);
    // The end of a swipe from before.
    end();
    expect(scroll.settled).toBe(0);
    moveTo(1200);
    end();
    expect(scroll.settled).toBe(4);
  });

  it("tells the slide that somebody swipes to, once", () => {
    const onIndexChange = vi.fn();
    render(<Row onIndexChange={onIndexChange} />);
    for (const place of [100, 200, 280, 300]) moveTo(place);
    expect(onIndexChange.mock.calls).toEqual([[1]]);
    // A finger may still lie on it.
    pass(120);
    expect(scroll.settled).toBe(0);
    end();
    expect(scroll.settled).toBe(1);
    // It is there already, so nothing is scrolled.
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("takes a quiet time for the end in a browser that never says it", () => {
    const says = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "onscrollend");
    Reflect.deleteProperty(HTMLElement.prototype, "onscrollend");
    render(<Row />);
    if (says) Object.defineProperty(HTMLElement.prototype, "onscrollend", says);
    moveTo(300);
    expect(scroll.settled).toBe(0);
    pass(120);
    expect(scroll.settled).toBe(1);
  });

  it("goes back to the number that stays, after a while", () => {
    const onIndexChange = vi.fn();
    render(<Row isHeld index={1} onIndexChange={onIndexChange} />);
    scrollTo.mockClear();
    moveTo(600);
    expect(onIndexChange).toHaveBeenCalledExactlyOnceWith(2);
    end();
    expect(scrollTo).not.toHaveBeenCalled();
    pass(500);
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ left: 300, behavior: "smooth" });
  });

  it("lets go of a way at a touch, or at a wheel along it", () => {
    render(<Row />);
    const start = () => act(() => scroll.bring(4));
    start();
    row().dispatchEvent(new WheelEvent("wheel", { deltaY: 90 }));
    expect(row().style.scrollSnapType).toBe("none");
    row().dispatchEvent(new WheelEvent("wheel", { deltaX: 90, deltaY: 5 }));
    expect(row().style.scrollSnapType).toBe("");
    start();
    row().dispatchEvent(new Event("touchstart"));
    expect(row().style.scrollSnapType).toBe("");
  });

  it("counts from the right where one reads from there", () => {
    isTurned = true;
    const onIndexChange = vi.fn();
    render(<Row index={1} onIndexChange={onIndexChange} />);
    expect(scrollTo).toHaveBeenLastCalledWith({ left: -300, behavior: "instant" });
    moveTo(-600);
    expect(onIndexChange).toHaveBeenCalledExactlyOnceWith(2);
  });

  it("jumps with reduced motion, and where it is told to", () => {
    const { unmount } = render(<Row />);
    act(() => scroll.bring(2, true));
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 600, behavior: "instant" });
    expect(scroll.settled).toBe(2);
    unmount();
    setReducedMotion(true);
    render(<Row />);
    act(() => screen.getByRole("button").click());
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 1200, behavior: "instant" });
  });

  it("knows nothing while it is hidden, and comes back to its slide", () => {
    room = 0;
    render(<Row index={2} />);
    expect(scroll.reading).toBeUndefined();
    expect(scrollTo).not.toHaveBeenCalled();
    room = 300;
    act(() => triggerResize(row()));
    expect(scroll.reading?.stops).toHaveLength(5);
    expect(at()).toBe(600);
  });

  it("keeps its slide in another width, also when the browser scrolls first", () => {
    const onIndexChange = vi.fn();
    render(<Row index={2} onIndexChange={onIndexChange} />);
    [room, size] = [200, 200];
    // What a browser does with a row that is shorter now.
    moveTo(800);
    expect(at()).toBe(400);
    act(() => triggerResize(row()));
    expect(at()).toBe(400);
    expect(onIndexChange).not.toHaveBeenCalled();
  });

  it("keeps the slide when others come before it, and tells its new number", async () => {
    const onIndexChange = vi.fn();
    const props = { index: 1, onIndexChange };
    const { rerender } = render(<Row {...props} />);
    const [, slide] = row().children;
    rerender(<Row {...props} names={["y", "z", "a", "b", "c", "d", "e"]} />);
    // A MutationObserver tells it.
    await act(async () => {});
    expect(onIndexChange).toHaveBeenCalledExactlyOnceWith(3);
    expect(at()).toBe(900);
    expect(slide && scroll.isHere(slide)).toBe(true);
    expect(row().children[1] && scroll.isHere(row().children[1] as Element)).toBe(false);
  });

  it("goes to the last one when its own is gone", async () => {
    const onIndexChange = vi.fn();
    const { rerender } = render(<Row index={4} onIndexChange={onIndexChange} />);
    rerender(<Row index={4} names={["a", "b"]} onIndexChange={onIndexChange} />);
    await act(async () => {});
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    expect(at()).toBe(300);
  });

  it("tells how much of the row has been in view", () => {
    const onProgress = vi.fn();
    render(<Row onProgress={onProgress} />);
    expect(onProgress).toHaveBeenLastCalledWith(0.2);
    moveTo(600);
    expect(onProgress).toHaveBeenLastCalledWith(0.6);
    // A phone lets it go a little too far.
    moveTo(1260);
    expect(onProgress).toHaveBeenLastCalledWith(1);
  });
});

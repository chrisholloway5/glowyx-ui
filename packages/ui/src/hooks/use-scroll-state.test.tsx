import { act, render, screen } from "@testing-library/react";
import { type CSSProperties, StrictMode, useEffect, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MockResizeObserver, triggerResize } from "../../test/observers.js";
import { type UseScrollStateOptions, useScrollState } from "./use-scroll-state.js";

type Options = Omit<UseScrollStateOptions, "target">;

function Area({
  name = "area",
  gone = false,
  style,
  onRender,
  onProgress,
  ...options
}: Options & {
  name?: string;
  gone?: boolean;
  style?: CSSProperties;
  onRender?: () => void;
  onProgress?: (progress: number) => void;
}) {
  const target = useRef<HTMLDivElement>(null);
  const { subscribe, ...answers } = useScrollState({ target, ...options });
  useEffect(() => (onProgress ? subscribe(onProgress) : undefined), [subscribe, onProgress]);
  onRender?.();
  return (
    <>
      {gone || (
        <div ref={target} data-testid={name} style={style}>
          <p>Harbour</p>
        </div>
      )}
      <output>{JSON.stringify(answers)}</output>
    </>
  );
}

function Page(options: Options) {
  const { subscribe: _, ...answers } = useScrollState(options);
  return <output>{JSON.stringify(answers)}</output>;
}

/** Sizes that jsdom doesn't work out: 100px of room, and this much in it. */
function stubSizes(el: Element, content = 500) {
  for (const side of ["Height", "Width"]) {
    Object.defineProperty(el, `client${side}`, { value: 100, configurable: true });
    Object.defineProperty(el, `scroll${side}`, { value: content, configurable: true });
  }
}

const answers = () => JSON.parse(screen.getByRole("status").textContent ?? "");
const area = () => screen.getByTestId("area");
const frame = () => act(() => vi.advanceTimersByTime(16));

function scrollTo(el: Element, at: number, side: "scrollTop" | "scrollLeft" = "scrollTop") {
  // Defined, not set: jsdom would hold a place before the start at 0.
  Object.defineProperty(el, side, { value: at, configurable: true, writable: true });
  (el === document.documentElement ? document : el).dispatchEvent(new Event("scroll"));
  frame();
}

/** An area with more in it than fits, once that has been noticed. */
function renderArea(props: Parameters<typeof Area>[0] = {}, content = 500) {
  const view = render(<Area {...props} />);
  stubSizes(area(), content);
  act(() => triggerResize(area()));
  frame();
  return view;
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  for (const key of ["scrollTop", "scrollLeft", "clientHeight", "scrollHeight"]) {
    Reflect.deleteProperty(document.documentElement, key);
  }
});

describe("useScrollState", () => {
  it("is at the start and holds nothing more on a server", () => {
    expect(renderToString(<Page />).replaceAll("&quot;", '"')).toContain(
      '{"atStart":true,"atEnd":true,"direction":null,"overflowing":false}',
    );
  });

  it("says where an area stands and which way it went", () => {
    renderArea();
    expect(answers()).toEqual({ atStart: true, atEnd: false, direction: null, overflowing: true });
    scrollTo(area(), 200);
    expect(answers()).toMatchObject({ atStart: false, atEnd: false, direction: "forward" });
    scrollTo(area(), 399.4);
    expect(answers()).toMatchObject({ atEnd: true, direction: "forward" });
    scrollTo(area(), 0.6);
    expect(answers()).toMatchObject({ atStart: true, atEnd: false, direction: "back" });
  });

  it("keeps the direction on a move under the threshold, and counts from the furthest point", () => {
    renderArea();
    scrollTo(area(), 100);
    scrollTo(area(), 93);
    expect(answers().direction).toBe("forward");
    scrollTo(area(), 98);
    scrollTo(area(), 93);
    expect(answers().direction).toBe("forward");
    scrollTo(area(), 92);
    expect(answers().direction).toBe("back");
  });

  it("follows a changed threshold", () => {
    const { rerender } = renderArea({ threshold: 50 });
    scrollTo(area(), 40);
    expect(answers().direction).toBe(null);
    rerender(<Area threshold={10} />);
    scrollTo(area(), 41);
    expect(answers().direction).toBe("forward");
  });

  it("takes places past the ends for the ends", () => {
    const onProgress = vi.fn();
    renderArea({ onProgress });
    scrollTo(area(), 460);
    expect(answers().atEnd).toBe(true);
    expect(onProgress).toHaveBeenLastCalledWith(1);
    scrollTo(area(), 400);
    expect(answers().direction).toBe("forward");
    scrollTo(area(), -60);
    expect(answers()).toMatchObject({ atStart: true, direction: "back" });
    expect(onProgress).toHaveBeenLastCalledWith(0);
    scrollTo(area(), 0);
    expect(answers().direction).toBe("back");
  });

  it("notices content that grows, and that everything fits again", () => {
    renderArea({}, 100);
    expect(answers()).toMatchObject({ overflowing: false, atEnd: true });
    stubSizes(area(), 300);
    act(() => triggerResize(screen.getByText("Harbour")));
    frame();
    expect(answers()).toMatchObject({ overflowing: true, atEnd: false });
    stubSizes(area(), 101);
    act(() => triggerResize(screen.getByText("Harbour")));
    frame();
    expect(answers()).toMatchObject({ overflowing: false, atEnd: true });
  });

  it("watches what is added to the area, and lets go of what is taken out", async () => {
    renderArea();
    const added = document.createElement("p");
    area().append(added);
    await act(() => Promise.resolve());
    const observed = () => [...MockResizeObserver.instances].flatMap((one) => [...one.elements]);
    expect(observed()).toContain(added);
    added.remove();
    await act(() => Promise.resolve());
    expect(observed()).not.toContain(added);
  });

  it("doesn't take a jump of the browser's for a move", () => {
    renderArea();
    scrollTo(area(), 300);
    scrollTo(area(), 200);
    expect(answers().direction).toBe("back");
    // Something above grew, and the browser kept what people read in its place.
    stubSizes(area(), 700);
    scrollTo(area(), 400);
    expect(answers().direction).toBe("back");
    scrollTo(area(), 450);
    expect(answers().direction).toBe("forward");
    // The end was taken away from under it.
    stubSizes(area(), 300);
    scrollTo(area(), 200);
    expect(answers()).toMatchObject({ direction: "forward", atEnd: true });
  });

  it("starts at the start from right to left", () => {
    renderArea({ axis: "x", style: { direction: "rtl" } });
    expect(answers()).toMatchObject({ atStart: true, atEnd: false });
    scrollTo(area(), -100, "scrollLeft");
    expect(answers()).toMatchObject({ atStart: false, direction: "forward" });
    scrollTo(area(), -400, "scrollLeft");
    expect(answers()).toMatchObject({ atEnd: true });
    scrollTo(area(), 30, "scrollLeft");
    expect(answers()).toMatchObject({ atStart: true, direction: "back" });
  });

  it("stands at the end of a reversed column, as a chat does", () => {
    renderArea({ style: { display: "flex", flexDirection: "column-reverse" } });
    expect(answers()).toMatchObject({ atStart: false, atEnd: true });
    scrollTo(area(), -400);
    expect(answers()).toMatchObject({ atStart: true, atEnd: false, direction: "back" });
  });

  it("renders only when an answer changes, and gives the progress all the while", () => {
    const onRender = vi.fn();
    const onProgress = vi.fn();
    renderArea({ onRender, onProgress });
    scrollTo(area(), 100);
    onRender.mockClear();
    onProgress.mockClear();
    scrollTo(area(), 200);
    scrollTo(area(), 300);
    expect(onRender).not.toHaveBeenCalled();
    expect(onProgress.mock.calls).toEqual([[0.5], [0.75]]);
  });

  it("reads once a frame, however often it is told", () => {
    const onProgress = vi.fn();
    renderArea({ onProgress });
    onProgress.mockClear();
    for (const at of [40, 80, 120]) {
      area().scrollTop = at;
      area().dispatchEvent(new Event("scroll"));
    }
    expect(onProgress).not.toHaveBeenCalled();
    frame();
    expect(onProgress.mock.calls).toEqual([[0.3]]);
  });

  it("shares one listener among all who ask about the page, and leaves none", () => {
    const add = vi.spyOn(document, "addEventListener");
    const remove = vi.spyOn(document, "removeEventListener");
    const scrolls = (spy: typeof add | typeof remove) =>
      spy.mock.calls.filter(([type]) => type === "scroll").length;
    const { rerender, unmount } = render(
      <>
        <Page />
        <Page threshold={40} />
      </>,
    );
    expect(scrolls(add)).toBe(1);
    stubSizes(document.documentElement);
    scrollTo(document.documentElement, 20);
    expect(
      screen.getAllByRole("status").map((el) => JSON.parse(el.textContent ?? "").direction),
    ).toEqual(["forward", null]);
    rerender(<Page />);
    expect(scrolls(remove)).toBe(0);
    unmount();
    expect(scrolls(remove)).toBe(1);
    expect(MockResizeObserver.instances.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("goes back to the beginning when the area goes away, and finds it again", () => {
    const { rerender } = renderArea();
    scrollTo(area(), 400);
    rerender(<Area gone />);
    expect(answers()).toEqual({ atStart: true, atEnd: true, direction: null, overflowing: false });
    expect(MockResizeObserver.instances.size).toBe(0);
    rerender(<Area />);
    stubSizes(area());
    scrollTo(area(), 50);
    expect(answers()).toMatchObject({ overflowing: true, direction: "forward" });
  });

  it("still listens under StrictMode, and stops on unmount", () => {
    const { unmount } = render(<Area />, { wrapper: StrictMode });
    stubSizes(area());
    scrollTo(area(), 50);
    expect(answers().direction).toBe("forward");
    expect(MockResizeObserver.instances.size).toBe(1);
    unmount();
    expect(MockResizeObserver.instances.size).toBe(0);
  });
});

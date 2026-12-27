import { act, render, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseSpringOptions, useSpring } from "./use-spring.js";

type OnFrame = (value: number) => void;

/** The hook asks for a frame only while it moves, so the frames asked for are the work it does. */
let asked: ReturnType<typeof vi.spyOn>;
let reduced = false;
const listeners = new Set<() => void>();

function Probe({ target }: { target: number }) {
  return <p>{useSpring(target)}</p>;
}

/** One frame. The first frame of a run only measures the time, so two of them move it once. */
const step = () => act(() => vi.advanceTimersByTime(16));

/** Runs on until it is still. Each step lets React draw, as a page does between two frames. */
const settle = () => {
  for (let i = 0; i < 40; i++) act(() => vi.advanceTimersByTime(50));
};

function setReduced(on: boolean) {
  reduced = on;
  act(() => {
    for (const listener of [...listeners]) listener();
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  reduced = false;
  listeners.clear();
  asked = vi.spyOn(window, "requestAnimationFrame");
  vi.spyOn(window, "matchMedia").mockImplementation(
    (media) =>
      ({
        media,
        get matches() {
          return reduced;
        },
        onchange: null,
        addEventListener: (_: string, listener: () => void) => listeners.add(listener),
        removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
        addListener: (listener: () => void) => listeners.add(listener),
        removeListener: (listener: () => void) => listeners.delete(listener),
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useSpring", () => {
  it("stands on the target at first and asks for no frame", () => {
    const { result } = renderHook(() => useSpring(40));
    expect(result.current).toBe(40);
    expect(asked).not.toHaveBeenCalled();
    settle();
    expect(result.current).toBe(40);
    expect(asked).not.toHaveBeenCalled();
  });

  it("moves towards a new target and ends exactly on it", () => {
    const { result, rerender } = renderHook(({ target }: { target: number }) => useSpring(target), {
      initialProps: { target: 0 },
    });
    rerender({ target: 100 });
    step();
    step();
    expect(result.current).toBeGreaterThan(0);
    expect(result.current).toBeLessThan(100);
    settle();
    expect(result.current).toBe(100);
    const still = asked.mock.calls.length;
    expect(still).toBeGreaterThan(0);
    act(() => vi.advanceTimersByTime(1000));
    expect(asked).toHaveBeenCalledTimes(still);
  });

  it("keeps its speed when the target changes on the way", () => {
    const { result, rerender } = renderHook(({ target }: { target: number }) => useSpring(target), {
      initialProps: { target: 0 },
    });
    rerender({ target: 100 });
    act(() => vi.advanceTimersByTime(128));
    const midway = result.current;
    expect(midway).toBeGreaterThan(0);
    expect(midway).toBeLessThan(100);
    // It goes on the way it was going, instead of turning at once.
    rerender({ target: 0 });
    step();
    expect(result.current).toBeGreaterThan(midway);
    settle();
    expect(result.current).toBe(0);
  });

  it("is there at once with reduced motion, also when that is switched on in the middle", () => {
    setReduced(true);
    const { result, rerender } = renderHook(({ target }: { target: number }) => useSpring(target), {
      initialProps: { target: 0 },
    });
    rerender({ target: 100 });
    expect(result.current).toBe(100);
    expect(asked).not.toHaveBeenCalled();

    setReduced(false);
    rerender({ target: 0 });
    step();
    step();
    expect(result.current).toBeLessThan(100);
    setReduced(true);
    expect(result.current).toBe(0);
  });

  it("calls onFrame with each number and draws nothing", () => {
    const onFrame = vi.fn<OnFrame>();
    const { result, rerender } = renderHook(
      ({ target }: { target: number }) => useSpring(target, { onFrame }),
      { initialProps: { target: 0 } },
    );
    expect(onFrame).toHaveBeenCalledTimes(1);
    expect(onFrame).toHaveBeenNthCalledWith(1, 0);
    rerender({ target: 100 });
    // It gives back the target, never a number on the way.
    expect(result.current).toBe(100);
    settle();
    const values = onFrame.mock.calls.map(([value]) => value);
    expect(values).toContain(100);
    expect(values.some((value) => value > 0 && value < 100)).toBe(true);
    expect(onFrame).toHaveBeenLastCalledWith(100);
  });

  it("reports an onFrame that throws, and leaves the page where it is", () => {
    const report = vi.fn();
    vi.stubGlobal("reportError", report);
    const fault = new Error("No such element");
    const { result } = renderHook(() =>
      useSpring(3, {
        onFrame: () => {
          throw fault;
        },
      }),
    );
    vi.unstubAllGlobals();
    expect(result.current).toBe(3);
    expect(report).toHaveBeenCalledWith(fault);
  });

  it("asks for no frame once it is still, nor after unmounting", () => {
    const onFrame = vi.fn<OnFrame>();
    const { rerender, unmount } = renderHook(
      ({ target }: { target: number }) => useSpring(target, { onFrame }),
      { initialProps: { target: 0 } },
    );
    rerender({ target: 100 });
    settle();
    expect(onFrame).toHaveBeenLastCalledWith(100);
    const still = asked.mock.calls.length;
    const heard = onFrame.mock.calls.length;
    act(() => vi.advanceTimersByTime(1000));
    expect(asked).toHaveBeenCalledTimes(still);
    expect(onFrame).toHaveBeenCalledTimes(heard);

    rerender({ target: 0 });
    step();
    step();
    unmount();
    const gone = asked.mock.calls.length;
    const last = onFrame.mock.calls.length;
    act(() => vi.advanceTimersByTime(1000));
    expect(asked).toHaveBeenCalledTimes(gone);
    expect(onFrame).toHaveBeenCalledTimes(last);
  });

  it("leaves it where it is when the target isn't a number", () => {
    const { result, rerender } = renderHook(({ target }: { target: number }) => useSpring(target), {
      initialProps: { target: 10 },
    });
    rerender({ target: Number.NaN });
    expect(result.current).toBe(10);
    settle();
    expect(result.current).toBe(10);
    rerender({ target: 50 });
    settle();
    expect(result.current).toBe(50);
  });

  it("begins with the first number when there was none before", () => {
    const { result, rerender } = renderHook(({ target }: { target: number }) => useSpring(target), {
      initialProps: { target: Number.NaN },
    });
    expect(result.current).toBeNaN();
    rerender({ target: 50 });
    expect(result.current).toBe(50);
    rerender({ target: 80 });
    settle();
    expect(result.current).toBe(80);
  });

  it("goes on from the same place when the number changes hands", () => {
    const onFrame = vi.fn<OnFrame>();
    const { result, rerender } = renderHook(
      ({ options }: { options: UseSpringOptions }) => useSpring(100, options),
      { initialProps: { options: {} as UseSpringOptions } },
    );
    rerender({ options: { onFrame } });
    expect(onFrame).toHaveBeenLastCalledWith(100);
    rerender({ options: {} });
    expect(result.current).toBe(100);
  });

  it("goes on moving while the target changes at each frame, as behind a pointer", () => {
    const { result, rerender } = renderHook(({ target }: { target: number }) => useSpring(target), {
      initialProps: { target: 0 },
    });
    for (let target = 100; target < 110; target++) {
      rerender({ target });
      step();
    }
    expect(result.current).toBeGreaterThan(50);
  });

  it("takes new options at the next frame and begins nothing anew", () => {
    const { result, rerender } = renderHook(
      ({ target, options }: { target: number; options: UseSpringOptions }) =>
        useSpring(target, options),
      { initialProps: { target: 0, options: {} } },
    );
    rerender({ target: 100, options: {} });
    step();
    step();
    const midway = result.current;
    expect(midway).toBeGreaterThan(0);
    // A stiffer spring counts at the next frame, and the number goes on from where it is.
    rerender({ target: 100, options: { rate: 60 } });
    step();
    expect(result.current).toBeGreaterThan(midway);
    settle();
    expect(result.current).toBe(100);
  });

  it("uses a new onFrame without beginning anew", () => {
    const first = vi.fn<OnFrame>();
    const second = vi.fn<OnFrame>();
    const { rerender } = renderHook(
      ({ target, onFrame }: { target: number; onFrame: OnFrame }) => useSpring(target, { onFrame }),
      { initialProps: { target: 0, onFrame: first } },
    );
    rerender({ target: 100, onFrame: second });
    settle();
    expect(first).toHaveBeenCalledTimes(1);
    expect(second.mock.calls.length).toBeGreaterThan(1);
    expect(second).toHaveBeenLastCalledWith(100);
  });

  it("works in StrictMode and on a server", () => {
    const tree = (
      <StrictMode>
        <Probe target={42} />
      </StrictMode>
    );
    expect(renderToString(tree)).toBe("<p>42</p>");
    const { rerender } = render(tree);
    rerender(
      <StrictMode>
        <Probe target={80} />
      </StrictMode>,
    );
    settle();
    expect(document.body.textContent).toBe("80");
  });
});

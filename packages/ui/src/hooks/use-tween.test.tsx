import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseTweenOptions, useTween } from "./use-tween.js";

/** Frames we hand over ourselves, at the time the clock says, so that no real time is waited for. */
function makeFrames() {
  let queue: { id: number; run: (now: number) => void }[] = [];
  let next = 0;
  return {
    request(callback: (time: number) => void): number {
      next += 1;
      queue.push({ id: next, run: callback });
      return next;
    },
    cancel(id: number): void {
      queue = queue.filter((frame) => frame.id !== id);
    },
    /** Moves the clock on by `ms` and hands over the frames asked for so far. */
    advance(ms: number): void {
      vi.advanceTimersByTime(ms);
      const due = queue;
      queue = [];
      for (const frame of due) frame.run(performance.now());
    },
    reset(): void {
      queue = [];
    },
    /** How many frames are still asked for. */
    pending(): number {
      return queue.length;
    },
  };
}

const frames = makeFrames();
const linear = (progress: number): number => progress;

interface Props extends UseTweenOptions {
  value: number;
}

const start = (initialProps: Props) =>
  renderHook(({ value, ...options }: Props) => useTween(value, options), {
    initialProps,
    wrapper: StrictMode,
  });

function setReducedMotion(reduced: boolean): void {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: reduced && query.includes("reduced-motion"),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

function Probe({ value }: { value: number }) {
  return <p>{useTween(value)}</p>;
}

describe("useTween", () => {
  beforeEach(() => {
    frames.reset();
    // The clock of the page and the clock of the frames are one and the same, as in a browser.
    vi.useFakeTimers({
      toFake: ["Date", "performance", "setTimeout", "clearTimeout", "setInterval", "clearInterval"],
    });
    vi.stubGlobal("requestAnimationFrame", frames.request);
    vi.stubGlobal("cancelAnimationFrame", frames.cancel);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("shows the first value at once, and on a server", () => {
    const { result } = start({ value: 5 });
    expect(result.current).toBe(5);
    expect(frames.pending()).toBe(0);

    expect(renderToString(<Probe value={7} />)).toContain(">7</p>");
  });

  it("is on its way after half the time and exact at the end", () => {
    const onDone = vi.fn();
    const { result, rerender } = start({ value: 0, duration: 400, easing: linear, onDone });
    rerender({ value: 100, duration: 400, easing: linear, onDone });
    expect(frames.pending()).toBe(1);

    act(() => frames.advance(200));
    expect(result.current).toBe(50);
    expect(onDone).not.toHaveBeenCalled();

    act(() => frames.advance(200));
    expect(result.current).toBe(100);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledWith(100);
    expect(frames.pending()).toBe(0);
  });

  it("lands at once when a frame comes a minute late", () => {
    const onDone = vi.fn();
    const { result, rerender } = start({ value: 0, duration: 400, easing: linear, onDone });
    rerender({ value: 100, duration: 400, easing: linear, onDone });
    act(() => frames.advance(60_000));
    expect(result.current).toBe(100);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(frames.pending()).toBe(0);
  });

  it("starts a new value in the middle from what is shown", () => {
    const onDone = vi.fn();
    const { result, rerender } = start({ value: 0, duration: 400, easing: linear, onDone });
    rerender({ value: 100, duration: 400, easing: linear, onDone });
    act(() => frames.advance(200));
    expect(result.current).toBe(50);

    rerender({ value: 200, duration: 400, easing: linear, onDone });
    act(() => frames.advance(200));
    expect(result.current).toBe(125);
    expect(onDone).not.toHaveBeenCalled();

    act(() => frames.advance(200));
    expect(result.current).toBe(200);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledWith(200);
  });

  it("stays where it is when the value goes and comes back before the first frame", () => {
    const { result, rerender } = start({ value: 0, duration: 400, easing: linear });
    rerender({ value: 100, duration: 400, easing: linear });
    rerender({ value: 0, duration: 400, easing: linear });
    act(() => frames.advance(200));
    expect(result.current).toBe(0);
    expect(frames.pending()).toBe(0);
  });

  it("tells when it is back where it began, also without a frame in between", () => {
    const onDone = vi.fn();
    const { result, rerender } = start({ value: 0, duration: 400, easing: linear, onDone });
    rerender({ value: 100, duration: 400, easing: linear, onDone });
    rerender({ value: 0, duration: 400, easing: linear, onDone });
    expect(result.current).toBe(0);
    // Whoever waits for the end of a way, with a button that is off meanwhile, must hear of it.
    expect(onDone).toHaveBeenCalledExactlyOnceWith(0);
    act(() => frames.advance(10_000));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("shows the end, and calls onDone, when motion is switched off on the way", () => {
    const onDone = vi.fn();
    const { result, rerender } = start({ value: 0, duration: 400, easing: linear, onDone });
    rerender({ value: 100, duration: 400, easing: linear, onDone });
    act(() => frames.advance(200));
    rerender({ value: 100, duration: 400, easing: linear, onDone, jump: true });
    expect(result.current).toBe(100);
    expect(onDone).toHaveBeenCalledExactlyOnceWith(100);
    rerender({ value: 100, duration: 400, easing: linear, onDone });
    expect(result.current).toBe(100);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("never draws an old number for a jump, nor counts from one that isn't finite", () => {
    const wrong: number[][] = [];
    const { rerender } = renderHook(
      ({ value, jump }: Props) => {
        const shown = useTween(value, { jump, easing: linear });
        if (!Object.is(shown, value)) wrong.push([value, shown]);
      },
      { initialProps: { value: 0, jump: true } as Props },
    );
    rerender({ value: 100, jump: true });
    rerender({ value: Number.POSITIVE_INFINITY });
    rerender({ value: 5 });
    expect(frames.pending()).toBe(0);
    expect(wrong).toEqual([]);
  });

  it("keeps the easing and the duration of the way under way", () => {
    const { result, rerender } = start({ value: 0, duration: 400, easing: linear });
    rerender({ value: 100, duration: 400, easing: linear });
    act(() => frames.advance(200));
    rerender({ value: 100, duration: 1000, easing: (progress: number) => progress });
    act(() => frames.advance(200));
    expect(result.current).toBe(100);
  });

  it("goes at once for jump, and says so", () => {
    const onDone = vi.fn();
    const { result, rerender } = start({ value: 0, duration: 400, easing: linear, onDone });
    rerender({ value: 100, duration: 400, easing: linear, onDone, jump: true });
    expect(result.current).toBe(100);
    expect(frames.pending()).toBe(0);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledWith(100);

    rerender({ value: 0, duration: 400, easing: linear, onDone, jump: true });
    expect(result.current).toBe(0);
    expect(onDone).toHaveBeenCalledTimes(2);
  });

  it("goes at once for reduced motion and for a duration of 0", () => {
    setReducedMotion(true);
    const { result, rerender } = start({ value: 0, duration: 400, easing: linear });
    rerender({ value: 100, duration: 400, easing: linear });
    expect(result.current).toBe(100);
    expect(frames.pending()).toBe(0);

    setReducedMotion(false);
    rerender({ value: 0, duration: 0, easing: linear });
    expect(result.current).toBe(0);
    expect(frames.pending()).toBe(0);
  });

  it("keeps the page when onDone throws, for those too who see no motion", () => {
    const report = vi.fn();
    vi.stubGlobal("reportError", report);
    const error = new Error("ours");
    const onDone = () => {
      throw error;
    };
    const { result, rerender } = start({ value: 0, jump: true, onDone });
    rerender({ value: 100, jump: true, onDone });
    expect(result.current).toBe(100);
    expect(report.mock.calls).toEqual([[error]]);
  });

  it("calls onDone once, and not for a way that was broken off", () => {
    const onDone = vi.fn();
    const { result, rerender, unmount } = start({
      value: 0,
      duration: 400,
      easing: linear,
      onDone,
    });
    rerender({ value: 100, duration: 400, easing: linear, onDone });
    act(() => frames.advance(100));
    rerender({ value: 300, duration: 400, easing: linear, onDone });
    act(() => frames.advance(400));
    expect(result.current).toBe(300);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledWith(300);

    unmount();
    act(() => frames.advance(10_000));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("starts nothing for the same value with new options", () => {
    const onDone = vi.fn();
    const { result, rerender } = start({ value: 10, duration: 400, easing: linear, onDone });
    rerender({ value: 10, duration: 800, easing: (progress: number) => progress, onDone: vi.fn() });
    rerender({ value: 10, duration: 800, easing: linear, onDone });
    expect(frames.pending()).toBe(0);
    expect(result.current).toBe(10);
    expect(onDone).not.toHaveBeenCalled();
  });

  it("shows a value that isn't finite as it is", () => {
    const { result, rerender } = start({ value: 0, duration: 400, easing: linear });
    rerender({ value: Number.NaN, duration: 400, easing: linear });
    expect(Number.isNaN(result.current)).toBe(true);
    expect(frames.pending()).toBe(0);
  });

  it("leaves nothing after unmounting, not even a frame that comes late", () => {
    const onDone = vi.fn();
    const { rerender, unmount } = start({ value: 0, duration: 400, easing: linear, onDone });
    rerender({ value: 100, duration: 400, easing: linear, onDone });
    act(() => frames.advance(100));
    unmount();
    expect(frames.pending()).toBe(0);
    act(() => frames.advance(10_000));
    expect(onDone).not.toHaveBeenCalled();
  });
});

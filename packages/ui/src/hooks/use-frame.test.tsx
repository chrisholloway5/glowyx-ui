import { act, render, renderHook } from "@testing-library/react";
import { useState } from "react";
import { flushSync } from "react-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useFrame } from "./use-frame.js";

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

/** Lets this many frames pass, and React render after each, as in a browser. */
function frames(count: number) {
  for (let i = 0; i < count; i++) act(() => vi.advanceTimersByTime(16));
}

function Loop({ onFrame }: { onFrame: () => void }) {
  useFrame(onFrame, true);
  return null;
}

/** A loop that takes itself off the page in its first frame, before that frame is over. */
function Leaving({ onFrame }: { onFrame: () => void }) {
  const [shown, setShown] = useState(true);
  if (!shown) return null;
  return (
    <Loop
      onFrame={() => {
        onFrame();
        flushSync(() => setShown(false));
      }}
    />
  );
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useFrame", () => {
  it("reports the seconds since the last frame", () => {
    const callback = vi.fn();
    renderHook(() => useFrame(callback, true));
    frames(3);
    expect(callback).toHaveBeenCalledTimes(2);
    for (const [delta] of callback.mock.calls) expect(delta).toBeCloseTo(0.016, 3);
  });

  it("never reports more than .05 s", () => {
    const frameAt = handFrames();
    const callback = vi.fn();
    renderHook(() => useFrame(callback, true));
    frameAt(0);
    frameAt(16);
    frameAt(2016);
    expect(callback.mock.calls).toEqual([[0.016], [0.05]]);
  });

  it("calls the newest callback, without starting again", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook((callback: () => void) => useFrame(callback, true), {
      initialProps: first,
    });
    frames(2);
    rerender(second);
    frames(1);
    expect(first).toHaveBeenCalledTimes(1);
    // A loop that had started again would have reported nothing for its first frame.
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("stops when running goes to false, and its first frame after that reports nothing", () => {
    const callback = vi.fn();
    const { rerender } = renderHook((running: boolean) => useFrame(callback, running), {
      initialProps: true,
    });
    frames(2);
    expect(callback).toHaveBeenCalledTimes(1);
    rerender(false);
    expect(vi.getTimerCount()).toBe(0);
    frames(10);
    rerender(true);
    frames(1);
    expect(callback).toHaveBeenCalledTimes(1);
    frames(1);
    expect(callback).toHaveBeenCalledTimes(2);
  });

  it("is not called again when its callback unmounts the component", () => {
    const callback = vi.fn();
    render(<Leaving onFrame={callback} />);
    frames(5);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
});

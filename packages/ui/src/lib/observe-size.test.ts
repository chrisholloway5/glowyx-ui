import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MockResizeObserver, triggerResize } from "../../test/observers.js";
import { observeSize } from "./observe-size.js";

const element = (style = "") => {
  const div = document.createElement("div");
  div.style.cssText = style;
  document.body.append(div);
  return div;
};

const stops: (() => void)[] = [];
/** Watches until the test ends. */
const watch: typeof observeSize = (...args) => {
  const stop = observeSize(...args);
  stops.push(stop);
  return stop;
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("observeSize", () => {
  it("shares one observer among elements, and one more for the other box", () => {
    const [a, b] = [element(), element()];
    const onA = vi.fn();
    const onB = vi.fn();
    watch(a, onA);
    watch(b, onB);
    expect(MockResizeObserver.instances.size).toBe(1);
    watch(b, () => {}, { box: "content-box" });
    expect(MockResizeObserver.instances.size).toBe(2);

    triggerResize(a, 40, 30);
    expect(onA).toHaveBeenCalledExactlyOnceWith(
      { width: 40, height: 30 },
      expect.objectContaining({ target: a }),
    );
    expect(onB).not.toHaveBeenCalled();
  });

  it("stops one callback and leaves the other of the same element", () => {
    const a = element();
    const first = vi.fn();
    const second = vi.fn();
    const stop = watch(a, first);
    const stopSecond = watch(a, second);
    stop();
    stop();
    triggerResize(a, 10, 10);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
    stopSecond();
    expect(MockResizeObserver.instances.size).toBe(0);
  });

  it("starts anew after everything was stopped", () => {
    const a = element();
    observeSize(a, () => {})();
    const onSize = vi.fn();
    watch(a, onSize);
    triggerResize(a, 10, 10);
    expect(onSize).toHaveBeenCalledTimes(1);
  });

  it("doesn't tell the first of a size it knows when a second one joins", () => {
    const a = element();
    const first = vi.fn();
    const second = vi.fn();
    watch(a, first);
    triggerResize(a, 10, 10);
    watch(a, second);
    triggerResize(a, 10, 10);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("reports a hidden element as 0 by 0", () => {
    const a = element();
    const onSize = vi.fn();
    watch(a, onSize);
    triggerResize(a, 0, 0);
    expect(onSize.mock.calls[0]?.[0]).toEqual({ width: 0, height: 0 });
  });

  it("reports width and height the right way round for vertical text", () => {
    const a = element("writing-mode: vertical-rl");
    const onSize = vi.fn();
    watch(a, onSize);
    // The double's "width" is the inline size, which here runs from top to bottom.
    triggerResize(a, 120, 50);
    expect(onSize.mock.calls[0]?.[0]).toEqual({ width: 50, height: 120 });
  });

  it("keeps width and height where the style is empty, as in some stand-ins for a browser", () => {
    vi.stubGlobal("getComputedStyle", () => ({ writingMode: "" }));
    const a = element();
    const onSize = vi.fn();
    watch(a, onSize);
    triggerResize(a, 120, 50);
    expect(onSize.mock.calls[0]?.[0]).toEqual({ width: 120, height: 50 });
  });

  it("an error in one callback doesn't keep the next from its size", () => {
    const report = vi.fn();
    vi.stubGlobal("reportError", report);
    const a = element();
    const error = new Error("no");
    const next = vi.fn();
    watch(a, () => {
      throw error;
    });
    watch(a, next);
    triggerResize(a, 10, 10);
    expect(next).toHaveBeenCalledTimes(1);
    expect(report).toHaveBeenCalledExactlyOnceWith(error);
  });

  it("rests when its callback makes the size swing, with the last word on the real size", () => {
    const a = element();
    const seen: number[] = [];
    watch(a, ({ width }) => seen.push(width));
    const swing = (times: number) => {
      for (let i = 0; i < times; i++) {
        triggerResize(a, i % 2 === 0 ? 100 : 80, 10);
        vi.advanceTimersByTime(16);
      }
    };
    swing(40);
    expect(seen.length).toBeLessThan(8);
    const rested = seen.length;
    expect(seen.at(-1)).toBe(100);
    // Quiet now, at 80: said once more, so nobody is left with a wrong size.
    vi.advanceTimersByTime(200);
    expect(seen).toHaveLength(rested + 1);
    expect(seen.at(-1)).toBe(80);
    // Its callback answers with 100 again: that is the swing, and it rests for good.
    vi.advanceTimersByTime(16);
    triggerResize(a, 90, 10);
    expect(seen.at(-1)).toBe(90);
  });

  it("reports a size that comes back slowly each time", () => {
    const a = element();
    const onSize = vi.fn();
    watch(a, onSize);
    for (let i = 0; i < 20; i++) {
      triggerResize(a, i % 2 === 0 ? 100 : 80, 10);
      vi.advanceTimersByTime(300);
    }
    expect(onSize).toHaveBeenCalledTimes(20);
  });

  it("reports the size once where ResizeObserver is missing", async () => {
    vi.stubGlobal("ResizeObserver", undefined);
    const a = element("padding: 10px; border: 1px solid; box-sizing: border-box");
    a.getBoundingClientRect = () => new DOMRect(0, 0, 100, 60);
    const border = vi.fn();
    const content = vi.fn();
    const stopped = vi.fn();
    observeSize(a, border);
    observeSize(a, content, { box: "content-box" });
    observeSize(a, stopped)();
    expect(border).not.toHaveBeenCalled();
    await Promise.resolve();
    expect(border).toHaveBeenCalledExactlyOnceWith(
      { width: 100, height: 60 },
      expect.objectContaining({ target: a }),
    );
    expect(content.mock.calls[0]?.[0]).toEqual({ width: 78, height: 38 });
    expect(stopped).not.toHaveBeenCalled();
  });
});

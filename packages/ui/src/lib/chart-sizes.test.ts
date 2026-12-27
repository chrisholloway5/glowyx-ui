import { afterEach, describe, expect, it, vi } from "vitest";
import { MockResizeObserver, triggerResize } from "../../test/observers.js";
import { watchSizes } from "./chart-sizes.js";

const stops: (() => void)[] = [];
const watch: typeof watchSizes = (...args) => {
  const stop = watchSizes(...args);
  stops.push(stop);
  return stop;
};
const element = () => document.body.appendChild(document.createElement("div"));
const isWatched = (el: Element) =>
  [...MockResizeObserver.instances].some(({ elements }) => elements.has(el));
const nextFrame = () => new Promise((done) => requestAnimationFrame(done));

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe("watchSizes", () => {
  it("tells of every element, until it is stopped", () => {
    const [axis, label] = [element(), element()];
    const onSize = vi.fn();
    const stop = watch([axis, label], onSize, axis);
    triggerResize(axis);
    triggerResize(label);
    expect(onSize).toHaveBeenCalledTimes(2);
    stop();
    expect(isWatched(axis) || isWatched(label)).toBe(false);
  });

  it("lets whoever comes while a chart draws itself measure at once, and watch from the next frame on", async () => {
    const [axis, plot] = [element(), element()];
    const onPlot = vi.fn();
    watch([axis], () => void watch([plot], onPlot), axis);
    triggerResize(axis);
    expect(onPlot).toHaveBeenCalledTimes(1);
    expect(isWatched(plot)).toBe(false);
    await nextFrame();
    expect(isWatched(plot)).toBe(true);
  });

  it("doesn't begin to watch what went before the next frame", async () => {
    const [axis, plot] = [element(), element()];
    watch([axis], () => watch([plot], () => {})(), axis);
    triggerResize(axis);
    await nextFrame();
    expect(isWatched(plot)).toBe(false);
  });

  it("watches at once again after a chart that failed to draw", () => {
    const [axis, plot] = [element(), element()];
    const fail = () => {
      throw new Error("no room");
    };
    watch([axis], fail, axis);
    expect(() => triggerResize(axis)).toThrow("no room");
    watch([plot], () => {});
    expect(isWatched(plot)).toBe(true);
  });

  it("does nothing in a browser without a ResizeObserver", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    const onSize = vi.fn();
    watch([element()], onSize)();
    expect(onSize).not.toHaveBeenCalled();
  });
});

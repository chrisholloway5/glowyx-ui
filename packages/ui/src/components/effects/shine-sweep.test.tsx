import { act, fireEvent, render } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import {
  type MockAnimation,
  recordAnimate,
  setReducedMotion,
  triggerIntersection,
} from "../../../test/observers.js";
import { MotionScope } from "./pause-motion.js";
import { ShineSweep, type ShineSweepProps } from "./shine-sweep.js";

testEffectContract({
  slug: "shine-sweep",
  render: (props) => <ShineSweep {...props} />,
  decorative: true,
});

const size = { width: 200, height: 40 };
let passes: MockAnimation[] = [];

beforeEach(() => {
  Object.assign(size, { width: 200, height: 40 });
  passes = recordAnimate();
  vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(() => size.width);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(() => size.height);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** The light in a button, with what a test does to them. */
function show(props: ShineSweepProps = {}, button: { disabled?: boolean } = {}) {
  const { container, rerender } = render(
    <button type="button" {...button}>
      Book <ShineSweep {...props} />
    </button>,
  );
  const host = container.querySelector("button") as HTMLElement;
  const root = () => container.querySelector("[data-glowyx-shine-sweep]") as HTMLElement;
  return {
    host,
    root,
    set: (next: ShineSweepProps) =>
      rerender(
        <button type="button">
          Book <ShineSweep {...next} />
        </button>,
      ),
    come: (pointerType = "mouse") => fireEvent.pointerEnter(host, { pointerType }),
    see: (on = true) => act(() => triggerIntersection(root(), on)),
  };
}
const frames = (pass: MockAnimation | undefined) => (pass?.keyframes ?? []) as Keyframe[];
const ends = (pass: MockAnimation | undefined) =>
  frames(pass).map(({ transform }) =>
    Number(/translateX\((-?[\d.]+)px/.exec(String(transform))?.[1]),
  );
const slant = (pass: MockAnimation | undefined) =>
  frames(pass).map(({ transform }) => Number(/skewX\((-?[\d.]+)deg/.exec(String(transform))?.[1]));
const timing = (pass: MockAnimation | undefined) => pass?.options as KeyframeAnimationOptions;

describe("ShineSweep on a pointer or focus", () => {
  it("passes once when a mouse comes, and not for a finger", () => {
    const { come } = show();
    come("touch");
    expect(passes).toHaveLength(0);
    come();
    expect(passes).toHaveLength(1);
    come("pen");
    expect(passes).toHaveLength(2);
  });

  it("lets a pass finish: one that comes back meanwhile starts no second", () => {
    const { come } = show();
    come();
    Object.assign(passes[0] ?? {}, { playState: "running" });
    come();
    expect(passes).toHaveLength(1);
    expect(passes[0]?.cancel).not.toHaveBeenCalled();
    Object.assign(passes[0] ?? {}, { playState: "finished" });
    come();
    expect(passes).toHaveLength(2);
  });

  it("answers focus that is seen, and focus that moves on inside only once", () => {
    const { container } = render(
      <div>
        <a href="#one">One</a>
        <a href="#two">Two</a>
        <ShineSweep />
      </div>,
    );
    const [one, two] = [...container.querySelectorAll("a")];
    const matches = vi.spyOn(Element.prototype, "matches").mockReturnValue(false);
    fireEvent.focusIn(one as Element);
    expect(passes).toHaveLength(0);
    matches.mockImplementation((selector) => selector === ":focus-visible");
    fireEvent.focusIn(one as Element);
    expect(passes).toHaveLength(1);
    fireEvent.focusIn(two as Element, { relatedTarget: one });
    expect(passes).toHaveLength(1);
  });

  it("answers for the whole link around it, however deep it lies", () => {
    const { container } = render(
      <a href="#x">
        <span>
          <ShineSweep />
        </span>
        Harbour
      </a>,
    );
    fireEvent.pointerEnter(container.querySelector("a") as Element, { pointerType: "mouse" });
    expect(passes).toHaveLength(1);
  });

  it("leaves a disabled button dark, by either word for it", () => {
    const { host, come } = show();
    host.setAttribute("aria-disabled", "true");
    come();
    expect(passes).toHaveLength(0);
    host.removeAttribute("aria-disabled");
    (host as HTMLButtonElement).disabled = true;
    come();
    expect(passes).toHaveLength(0);
  });

  it("draws nothing under reduced motion, while paused, or in an element without a width", () => {
    const { come, set, root } = show({ paused: true });
    expect(root()).toHaveAttribute("data-paused", "asked");
    come();
    set({});
    expect(root()).not.toHaveAttribute("data-paused");
    act(() => setReducedMotion(true));
    come();
    act(() => setReducedMotion(false));
    size.width = 0;
    come();
    expect(passes).toHaveLength(0);
    size.width = 200;
    come();
    expect(passes).toHaveLength(1);
  });

  it("obeys the button that pauses the page", () => {
    const { container } = render(
      <MotionScope paused>
        <button type="button">
          Book <ShineSweep />
        </button>
      </MotionScope>,
    );
    fireEvent.pointerEnter(container.querySelector("button") as Element, { pointerType: "mouse" });
    expect(passes).toHaveLength(0);
  });
});

describe("the band", () => {
  it("starts and ends wholly outside, with the corners of its slant", () => {
    const { come } = show();
    come();
    const reach = 20 * Math.tan((20 * Math.PI) / 180) + 1;
    expect(ends(passes[0])).toEqual([
      expect.closeTo(-60 - reach, 0),
      expect.closeTo(200 + reach, 0),
    ]);
    expect(slant(passes[0])).toEqual([-20, -20]);
  });

  it("goes the other way, leaning the other way, in a right-to-left page", () => {
    const { come } = show({ style: { direction: "rtl" } });
    come();
    const [from = 0, to = 0] = ends(passes[0]);
    expect(from).toBeGreaterThan(200);
    expect(to).toBeLessThan(-60);
    expect(slant(passes[0])).toEqual([20, 20]);
  });

  it("takes longer over a wide element, up to a limit, or as long as it is told", () => {
    const { come, set } = show();
    come();
    size.width = 5000;
    come();
    set({ duration: 2 });
    come();
    expect(passes.map((pass) => timing(pass).duration)).toEqual([700, 1400, 2000]);
  });

  it.each([
    [2, 0.6],
    [-1, 0],
    [Number.NaN, 0.35],
    [undefined, 0.35],
  ])("holds the intensity in its range: %s", (intensity, opacity) => {
    const { come } = show({ intensity });
    come();
    expect(frames(passes[0]).map((frame) => frame.opacity)).toEqual([opacity, opacity]);
  });

  it("holds width and angle in their ranges", () => {
    const { root, set, come } = show({ width: 9, angle: 90 });
    const band = () => root().firstElementChild as HTMLElement;
    expect(band().style.width).toBe("100%");
    come();
    expect(slant(passes[0])).toEqual([-60, -60]);
    set({ width: 0 });
    expect(band().style.width).toBe("5%");
    set({ width: Number.NaN });
    expect(band().style.width).toBe("30%");
  });

  it("takes a colour of the caller's", () => {
    const { root } = show({ color: "gold" });
    expect(root().style.getPropertyValue("--glowyx-shine-sweep-light")).toBe(
      "linear-gradient(90deg, transparent, gold, transparent)",
    );
  });
});

describe("ShineSweep by itself", () => {
  it("passes once when it is first seen, in StrictMode too", () => {
    const { container } = render(
      <StrictMode>
        <ShineSweep playOn="view" />
      </StrictMode>,
    );
    const root = container.firstElementChild as Element;
    expect(passes).toHaveLength(0);
    for (const on of [true, false, true]) act(() => triggerIntersection(root, on));
    expect(passes).toHaveLength(1);
    fireEvent.pointerEnter(container, { pointerType: "mouse" });
    expect(passes).toHaveLength(1);
  });

  it("repeats after an interval, the first time too, and only while it is seen", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    const { root, see, set } = show({ playOn: "interval", interval: 2 });
    const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
    expect(root()).toHaveAttribute("data-paused", "");
    wait(5000);
    expect(passes).toHaveLength(0);
    see();
    expect(root()).not.toHaveAttribute("data-paused");
    wait(1900);
    expect(passes).toHaveLength(0);
    wait(200);
    expect(passes).toHaveLength(1);
    wait(4000);
    expect(passes).toHaveLength(3);
    see(false);
    wait(9000);
    expect(passes).toHaveLength(3);
    see();
    set({ playOn: "interval", interval: 2, paused: true });
    expect(root()).toHaveAttribute("data-paused", "asked");
    wait(9000);
    expect(passes).toHaveLength(3);
  });

  it("never repeats faster than once a second", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    const { see } = show({ playOn: "interval", interval: 0 });
    see();
    act(() => vi.advanceTimersByTime(3050));
    expect(passes).toHaveLength(3);
  });
});

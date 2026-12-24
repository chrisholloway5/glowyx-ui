import { act, render } from "@testing-library/react";
import { type CSSProperties, StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import {
  type MockAnimation,
  recordAnimate,
  setReducedMotion,
  triggerIntersection,
  triggerResize,
} from "../../../test/observers.js";
import { cobalt, coral, sun } from "../../lib/glow.js";
import { BorderBeam, type BorderBeamProps } from "./border-beam.js";

testEffectContract({
  slug: "border-beam",
  render: (props) => <BorderBeam {...props} />,
  continuous: true,
  decorative: true,
});

/** What a layout would say about every element. `shown` is whether there is one at all. */
const box = { width: 400, height: 200, shown: true };

/** A host with a beam inside. The beam gets its corners here, because jsdom has no `rounded-[inherit]`. */
function show(props: BorderBeamProps = {}, host: CSSProperties = {}) {
  const card = ({ style, ...rest }: BorderBeamProps) => (
    <div style={host}>
      <BorderBeam style={{ borderRadius: 20, ...style }} {...rest} />
    </div>
  );
  const { container, rerender, unmount } = render(card(props));
  const find = (selector: string) => [...container.querySelectorAll<HTMLElement>(selector)];
  return {
    host: container.firstElementChild as HTMLElement,
    beam: () => find("[data-glowyx-border-beam]")[0] as HTMLElement,
    ring: () => find("[data-border-beam-ring] [data-border-beam-light]"),
    spill: () => find("[data-border-beam-spill] [data-border-beam-light]"),
    set: (next: BorderBeamProps) => rerender(card(next)),
    unmount,
  };
}

/** The animations that have not been cancelled. */
const live = (made: MockAnimation[]) => made.filter((one) => !one.cancel.mock.calls.length);
/** Whether it moves. A new animation plays by itself, so one that nobody paused does. */
const plays = ({ play, pause }: MockAnimation) =>
  (play.mock.invocationCallOrder.at(-1) ?? 0.5) > (pause.mock.invocationCallOrder.at(-1) ?? 0);
const timing = (one: MockAnimation) => {
  const { duration, delay } = one.options as KeyframeAnimationOptions;
  return { duration: Number(duration), delay: Number(delay) };
};
/** Which part of the lap it is in, from 0 to 1. */
const share = (one: MockAnimation) => (Number(one.currentTime) / timing(one).duration) % 1;
/** Where a light is at each keyframe, in pixels, and when. */
const path = (one: MockAnimation) =>
  (one.keyframes as Keyframe[]).map(({ transform, offset }) => {
    const [x = 0, y = 0] = [...String(transform).matchAll(/-?[\d.]+(?=px)/g)].map(Number);
    return { x, y, offset: Number(offset) };
  });
const css = (el: HTMLElement, name: string) =>
  el.style.getPropertyValue(`--glowyx-border-beam-${name}`);

beforeEach(() => {
  Object.assign(box, { width: 400, height: 200, shown: true });
  const proto = HTMLElement.prototype;
  vi.spyOn(proto, "offsetWidth", "get").mockImplementation(() => box.width);
  vi.spyOn(proto, "offsetHeight", "get").mockImplementation(() => box.height);
  vi.spyOn(proto, "offsetParent", "get").mockImplementation(function (this: HTMLElement) {
    return box.shown ? this.parentElement : null;
  });
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("BorderBeam at rest", () => {
  const colour = (light: HTMLElement | undefined) => light && css(light, "color");

  it("draws ten lights on the border and three on the surface, in the glow colours", () => {
    const { beam, ring, spill } = show();
    expect(beam().tagName).toBe("SPAN");
    expect(ring()).toHaveLength(10);
    expect(spill()).toHaveLength(3);
    expect(colour(ring()[0])).toBe(`color-mix(in oklab, ${coral} 0%, ${cobalt})`);
    expect(colour(ring().at(-1))).toBe(`color-mix(in oklab, ${sun} 100%, ${coral})`);
  });

  it.each([
    [400, 26, 7],
    [1000, 32, 10],
    [0, 3, 3],
    [Number.NaN, 10, 3],
  ])("a length of %s has %s lights on the border and %s on the surface", (length, on, under) => {
    const { ring, spill } = show({ length });
    expect(ring()).toHaveLength(on);
    expect(spill()).toHaveLength(under);
  });

  it.each([
    [0, "1px"],
    [60, "20px"],
    [Number.NaN, "2px"],
    [3, "3px"],
  ])("a width of %s is %s", (width, drawn) => {
    expect(css(show({ width }).beam(), "width")).toBe(drawn);
  });

  it("takes any number of colours", () => {
    const head = (colors?: readonly string[]) => {
      const { ring, unmount } = show({ colors });
      const found = colour(ring()[0]);
      unmount();
      return found;
    };
    const brand = ["red", "blue", "lime", "gold"] as const;
    expect(head(["red"])).toBe("color-mix(in oklab, red 0%, red)");
    expect(head(brand)).toBe("color-mix(in oklab, blue 0%, red)");
    expect(head([])).toBe(head());
  });

  it("rests on the left side, head first, and gets fainter towards its end", () => {
    const { ring } = show();
    const read = (name: string) => ring().map((light) => css(light, name));
    expect(read("rest").slice(0, 2)).toEqual(["0px", "15.6px"]);
    expect(read("rest").at(-1)).toBe("140px");
    expect([read("alpha")[0], read("alpha").at(-1)]).toEqual(["1", "0.15"]);
  });

  it("lies on its parent, in nobody's way, and is gone in forced colours and on paper", () => {
    expect(show().beam()).toHaveClass(
      "absolute",
      "inset-0",
      "pointer-events-none",
      "rounded-[inherit]",
      "forced-colors:hidden",
      "print:hidden",
    );
  });

  it("rests, with no error, where there is no animate", () => {
    const { beam, ring } = show();
    act(() => triggerIntersection(beam(), true));
    expect(ring()).toHaveLength(10);
    expect(beam().style.inset).toBe("");
  });
});

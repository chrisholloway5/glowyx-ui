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

describe("BorderBeam's way round", () => {
  it.each(["20px", "50%", "9999px", "48px 0px 24px 8px"])(
    "keeps one pace with corners of %s",
    (borderRadius) => {
      const made = recordAnimate();
      show({ style: { borderRadius } });
      const at = path(made[0] as MockAnimation);
      const paces = at.slice(1).flatMap((to, i) => {
        const from = at[i] as (typeof at)[number];
        const far = Math.hypot(to.x - from.x, to.y - from.y);
        // Corners that touch give two keyframes at one place.
        return far > 0.02 ? [far / (to.offset - from.offset)] : [];
      });
      expect(Math.max(...paces) / Math.min(...paces)).toBeLessThan(1.01);
      expect([at[0]?.offset, at.at(-1)?.offset]).toEqual([0, 1]);
      expect(
        Math.hypot((at.at(-1)?.x ?? 0) - (at[0]?.x ?? 9), (at.at(-1)?.y ?? 0) - (at[0]?.y ?? 9)),
      ).toBeLessThan(0.02);
    },
  );

  it("goes 140 pixels a second, and twice as far at speed 2", () => {
    const made = recordAnimate();
    const { set } = show();
    const lap = 2 * 360 + 2 * 160 + 2 * Math.PI * 19;
    const slow = timing(made[0] as MockAnimation).duration;
    expect(Math.abs(slow / ((lap / 140) * 1000) - 1)).toBeLessThan(0.01);
    set({ speed: 2 });
    expect(timing(live(made)[0] as MockAnimation).duration).toBeCloseTo(slow / 2, 3);
  });

  it("is as long as length says, up to 40% of the way round, and shrinks with a thin box", () => {
    const made = recordAnimate();
    /** Pixels between the first and the last light of the ring, and the size of a light. */
    const light = (props: BorderBeamProps) => {
      made.length = 0;
      const { beam, unmount } = show(props);
      const ring = made.filter((one) => one.target.closest("[data-border-beam-ring]")).map(timing);
      const { duration = 0, delay = 0 } = ring[0] ?? {};
      const found = [
        (((ring.at(-1)?.delay ?? 0) - delay) / duration) * (duration / 1000) * 140,
        Number.parseFloat(css(beam(), "ring-size")),
        Number.parseFloat(css(beam(), "spill-size")),
      ].map(Math.round);
      unmount();
      return found;
    };
    expect(light({})).toEqual([140, 40, 120]);
    Object.assign(box, { width: 100, height: 40 });
    const lap = 2 * 60 + 2 * Math.PI * 19;
    const [tail = 0, ring, spill] = light({ style: { borderRadius: 9999 } });
    expect(Math.abs(tail - 0.4 * lap)).toBeLessThan(1);
    expect([ring, spill]).toEqual([40, tail]);
    Object.assign(box, { width: 300, height: 16 });
    expect(light({})[1]).toBe(16);
  });

  it.each([
    ["1", 140, 400],
    ["1", 620, 1200],
    ["0.317", 620, 160],
  ])(
    "lights the surface at %s of its strength, %s px long in a box %s px wide",
    (alpha, length, side) => {
      recordAnimate();
      Object.assign(box, { width: side, height: side === 160 ? 100 : 400 });
      const { beam } = show({ length, style: { borderRadius: 12 } });
      expect(Number(css(beam(), "spill-alpha")).toFixed(3)).toBe(Number(alpha).toFixed(3));
    },
  );

  it("has larger lights on a bold line, up to the height of the box", () => {
    recordAnimate();
    const { beam, host, set } = show({ width: 20 });
    expect(css(beam(), "ring-size")).toBe("160px");
    box.height = 60;
    triggerResize(host);
    expect(css(beam(), "ring-size")).toBe("60px");
    set({ width: 4 });
    expect(css(beam(), "ring-size")).toBe("40px");
  });

  it("follows the inner side of a border that clips, and the element's own corners again without", () => {
    const made = recordAnimate();
    const clip = { border: "12px solid red", overflowX: "hidden" } as const;
    const { beam, host } = show({}, clip);
    expect(css(beam(), "corners")).toBe("8px 8px 8px 8px/8px 8px 8px 8px");
    // The middle of a 2px line, on the middle of an 8px corner.
    expect(path(made[0] as MockAnimation)[0]?.x).toBeCloseTo(8 - 7 * Math.SQRT1_2, 2);
    host.style.overflowX = "visible";
    triggerResize(host);
    expect(css(beam(), "corners")).toBe("");
  });

  it("starts in the middle of the top left corner and goes clockwise, along the middle of the line", () => {
    const made = recordAnimate();
    show();
    const at = path(made[0] as MockAnimation);
    const corner = 20 - 19 * Math.SQRT1_2;
    expect(Math.abs((at[0]?.x ?? 0) - corner)).toBeLessThan(0.05);
    expect(Math.abs((at[0]?.y ?? 0) - corner)).toBeLessThan(0.05);
    expect(Math.min(...at.map(({ y }) => y))).toBe(1);
    expect(Math.max(...at.map(({ x }) => x))).toBe(399);
    expect(at.find(({ y }) => y === 1)?.x).toBeLessThan(21);
  });

  it.each([
    ["-1px", {}],
    ["0px", { overflowX: "hidden" }],
    ["0px", { overflowX: "clip" }],
  ] as const)("reaches %s past a host with a 1px border and %o", (inset, more) => {
    recordAnimate();
    const { beam } = show({}, { border: "1px solid red", ...more });
    expect(beam().style.inset).toBe(inset);
  });

  it("waits for a host that isn't there yet", () => {
    const made = recordAnimate();
    box.shown = false;
    const { host } = show();
    expect(made).toHaveLength(0);
    box.shown = true;
    triggerResize(host);
    expect(live(made)).toHaveLength(13);
  });
});

describe("BorderBeam's stopping and going on", () => {
  const seen = (beam: () => HTMLElement, is = true) => act(() => triggerIntersection(beam(), is));
  /** Puts every light in the same part of its lap. */
  const put = (made: MockAnimation[], laps: number) => {
    for (const one of live(made)) one.currentTime = laps * timing(one).duration;
  };
  /** The share of the lap that every light is in, to three decimals. */
  const shares = (made: MockAnimation[]) => [
    ...new Set(live(made).map((one) => Number(share(one).toFixed(3)))),
  ];

  it("moves only once it is seen, all lights in one go", () => {
    const made = recordAnimate();
    const { beam } = show();
    expect(live(made).filter(plays)).toHaveLength(0);
    seen(beam);
    expect(live(made).filter(plays)).toHaveLength(13);
    seen(beam, false);
    expect(live(made).filter(plays)).toHaveLength(0);
  });

  it("stays paused through a resize, at the same share of the lap", () => {
    const made = recordAnimate();
    const { beam, host, set } = show();
    seen(beam);
    put(made, 1.25);
    set({ paused: true });
    expect(live(made).filter(plays)).toHaveLength(0);
    box.width = 300;
    triggerResize(host);
    expect(made).toHaveLength(26);
    expect(live(made)).toHaveLength(13);
    expect(live(made).filter(plays)).toHaveLength(0);
    expect(shares(made)).toEqual([0.25]);
  });

  it.each([{ speed: 3 }, { width: 6 }, { length: 160 }])(
    "keeps its place when it gets %o",
    (next) => {
      const made = recordAnimate();
      const { beam, set } = show();
      seen(beam);
      put(made, 0.7);
      const before = live(made);
      set(next);
      const now = live(made);
      expect(now.length).toBeGreaterThanOrEqual(13);
      expect(now.filter((one) => before.includes(one))).toEqual([]);
      expect(now.every(plays)).toBe(true);
      expect(shares(made)).toEqual([0.7]);
    },
  );

  it("only pauses at speed 0, and builds nothing for a new colour", () => {
    const made = recordAnimate();
    const { beam, set } = show({ speed: 2 });
    seen(beam);
    set({ speed: 0 });
    set({ speed: 0, colors: ["red"] });
    expect(made).toHaveLength(13);
    expect(made.filter(plays)).toHaveLength(0);
  });

  it("watches the host and not itself, also when render changes its tag", () => {
    const made = recordAnimate();
    const { beam, host, set } = show();
    triggerResize(beam());
    expect(made).toHaveLength(13);
    put(made, 0.4);
    set({ render: <em /> });
    expect(beam().tagName).toBe("EM");
    expect(live(made)).toHaveLength(13);
    expect(live(made).every(({ target }) => beam().contains(target))).toBe(true);
    expect(shares(made)).toEqual([0.4]);
    triggerResize(beam());
    expect(made).toHaveLength(26);
    triggerResize(host);
    expect(made).toHaveLength(39);
  });

  it("is built and never played under reduced motion", () => {
    setReducedMotion(true);
    const made = recordAnimate();
    const { beam } = show();
    seen(beam);
    expect(live(made)).toHaveLength(13);
    expect(made.flatMap((one) => one.play.mock.calls)).toEqual([]);
    expect(live(made).filter(plays)).toHaveLength(0);
  });

  it("cancels everything when it goes, and has one set of lights in StrictMode", () => {
    const made = recordAnimate();
    const { unmount } = render(
      <StrictMode>
        <div>
          <BorderBeam />
        </div>
      </StrictMode>,
    );
    expect(live(made)).toHaveLength(13);
    unmount();
    expect(live(made)).toHaveLength(0);
  });
});

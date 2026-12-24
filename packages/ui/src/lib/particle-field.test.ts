import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { countCanvasCalls, MockResizeObserver, triggerResize } from "../../test/observers.js";
import {
  createField,
  FALLOFF,
  type Field,
  type FieldOptions,
  shade,
  speck,
  stillHeat,
} from "./particle-field.js";

const box = { left: 0, top: 0, width: 960, height: 480 };

/** Circles in the still picture of the first `count` specks: one between two shades is drawn as two. */
function stillCircles(count: number, width: number, height: number): number {
  let circles = 0;
  for (let i = 0; i < count; i++) {
    const { u, v } = speck(i);
    circles += shade(stillHeat(u, v, width, height)).filter((weight) => weight >= 0.02).length;
  }
  return circles;
}

describe("a speck", () => {
  it("is in the same place everywhere", () => {
    const first = speck(0);
    expect(first.u).toBeCloseTo(0.27806, 6);
    expect(first.v).toBeCloseTo(0.136205, 6);
    expect(first.r).toBeCloseTo(0.816395, 6);
    expect(first.pace).toBeCloseTo(3.584427, 6);
    expect(speck(499).u).toBeCloseTo(0.96995, 6);
    expect(speck(499).v).toBeCloseTo(0.42187, 6);
  });

  it.each([
    [36, 3, 7],
    [209, 20, 34],
  ])("of the first %i, each eighth of the box holds %i to %i", (count, least, most) => {
    const cells = Array.from({ length: 8 }, () => 0);
    for (let i = 0; i < count; i++) {
      const { u, v } = speck(i);
      const cell = Math.floor(u * 4) + 4 * Math.floor(v * 2);
      cells[cell] = (cells[cell] ?? 0) + 1;
    }
    expect(Math.min(...cells)).toBeGreaterThanOrEqual(least);
    expect(Math.max(...cells)).toBeLessThanOrEqual(most);
  });

  it.each([
    [1, [1, 0, 0, 0]],
    [0.66, [0.5, 0.5, 0, 0]],
    [0.5, [0, 1, 0, 0]],
    [0.34, [0, 0.5, 0.5, 0]],
    [0.2, [0, 0, 1, 0]],
    [0.1, [0, 0, 0.5, 0.5]],
    [0, [0, 0, 0, 1]],
  ])("this warm, %s, is shaded %j", (heat, weights) => {
    shade(heat).forEach((weight, i) => {
      expect(weight).toBeCloseTo(weights[i] ?? Number.NaN, 2);
    });
  });

  it("is never between more than two shades, and never fainter there", () => {
    for (let i = 0; i <= 100; i++) {
      const weights = shade(i / 100);
      expect(weights.reduce((sum, weight) => sum + weight, 0)).toBeCloseTo(1, 10);
      expect(weights.filter((weight) => weight > 0).length).toBeLessThanOrEqual(2);
    }
  });

  it("is warm where the light has been", () => {
    expect(stillHeat(0.7, 0.34)).toBe(1);
    expect(stillHeat(0.16, 0.51)).toBeCloseTo(0.43, 2);
    expect(stillHeat(0.15, 0.74)).toBeCloseTo(0.243, 2);
    expect(stillHeat(0.95, 0.95)).toBe(0);
  });

  it("has light that fades to nothing", () => {
    expect(FALLOFF).toEqual([
      [0, 1],
      [0.2, 0.8],
      [0.4, 0.47],
      [0.6, 0.2],
      [0.8, 0.05],
      [1, 0],
    ]);
  });

  it("is one of 209 in a box of 960 × 480, 20 of them between two shades", () => {
    expect(stillCircles(209, 960, 480)).toBe(229);
  });
});

interface Circle {
  x: number;
  y: number;
  r: number;
  alpha: number;
  colour: string;
}

const colours = ["rgb(12, 15, 22)", "rgb(58, 107, 245)", "rgb(255, 111, 87)", "rgb(243, 209, 60)"];
let calls: Map<string, number>;
/** The last picture. */
let circles: Circle[] = [];
/** What it cleared before it drew there, and how many circles it had drawn by then. */
let cleared: (Omit<Circle, "colour"> & { before: number })[] = [];
/** The halos in it, by their middles. */
let halos: { x: number; y: number; width: number; height: number; alpha: number }[] = [];
let pictures = 0;
let field: Field | null = null;

const still: FieldOptions = { density: 1, speed: 1, interactive: false, still: true };

/** A section with the pieces of Particles in it, and its field in `field`. */
function build(options: Partial<FieldOptions> = {}) {
  const section = document.createElement("section");
  const root = document.createElement("div");
  const canvas = document.createElement("canvas");
  const light = document.createElement("div");
  const inks = colours.map((colour) => {
    const ink = document.createElement("i");
    ink.style.color = colour;
    ink.style.opacity = "0.5";
    return ink;
  });
  root.append(light, canvas, ...inks);
  section.append(root);
  document.body.append(section);
  field = createField(root, canvas, light, inks, { ...still, ...options });
  return { section, root, canvas, light, inks };
}

/** Plays that many seconds, in the longest steps `useFrame` gives. */
const play = (seconds: number) => {
  for (let i = 0; i < Math.round(seconds / 0.05); i++) field?.advance(0.05);
};
const placeOf = ({ x, y }: { x: number; y: number }) => `${x} ${y}`;
const places = () => new Set(circles.map(placeOf));
const move = (on: Element, clientX: number, clientY: number, pointerType = "mouse") =>
  on.dispatchEvent(
    new PointerEvent("pointermove", { bubbles: true, clientX, clientY, pointerType }),
  );
/** Where the light was moved to: x and y in pixels, and its size. */
const lamp = (light: HTMLElement): [x: number, y: number, size: number] => {
  const found = /translate3d\(([-\d.]+)px, ?([-\d.]+)px.*scale\(([-\d.]+)\)/.exec(
    light.style.transform,
  );
  return [Number(found?.[1]), Number(found?.[2]), Number(found?.[3])];
};
const resizeTo = (root: Element, width: number, height: number) => {
  Object.assign(box, { width, height });
  triggerResize(root);
};

describe("the field", () => {
  beforeEach(() => {
    Object.assign(box, { left: 0, top: 0, width: 960, height: 480 });
    vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(() => box.width);
    vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(() => box.height);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      () => new DOMRect(box.left, box.top, box.width, box.height),
    );
    calls = countCanvasCalls();
    circles = [];
    cleared = [];
    halos = [];
    pictures = 0;
    // Every canvas shares this one context, and it keeps what is set on it.
    const context = document.createElement("canvas").getContext("2d") as CanvasRenderingContext2D;
    context.clearRect = () => {
      circles = [];
      cleared = [];
      halos = [];
      pictures++;
    };
    const drawHalo = (_: CanvasImageSource, x: number, y: number, width = 0, height = 0) => {
      const middle = { x: x + width / 2, y: y + height / 2 };
      halos.push({ ...middle, width, height, alpha: context.globalAlpha });
    };
    context.drawImage = drawHalo;
    let path: Pick<Circle, "x" | "y" | "r"> = { x: 0, y: 0, r: 0 };
    context.arc = (x, y, r) => {
      path = { x, y, r };
    };
    context.fill = () => {
      const { globalAlpha: alpha, globalCompositeOperation: how } = context;
      if (how === "destination-out") cleared.push({ ...path, alpha, before: circles.length });
      else circles.push({ ...path, alpha, colour: String(context.fillStyle) });
    };
  });

  afterEach(() => {
    field?.destroy();
    field = null;
    document.body.replaceChildren();
    vi.unstubAllGlobals();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("draws the still picture at once", () => {
    const { light } = build();
    expect(circles).toHaveLength(229);
    expect(places().size).toBe(209);
    expect(pictures).toBe(1);
    expect(lamp(light)).toEqual([0, 0, 1]);
    expect(calls.get("createRadialGradient")).toBe(3);
  });

  it("draws a cold speck grey, and a lit one larger, over a halo", () => {
    build();
    const radius = new Map(
      Array.from({ length: 209 }, (_, i) => {
        const { u, v, r } = speck(i);
        return [placeOf({ x: u * 960, y: v * 480 }), r];
      }),
    );
    for (const circle of circles) {
      const larger = colours.indexOf(circle.colour) > 0 ? 1.2 : 1;
      expect(circle.r).toBeCloseTo((radius.get(placeOf(circle)) ?? Number.NaN) * larger, 10);
    }
    const lit = circles.filter(({ colour }) => colour !== colours[0]);
    expect(lit.length).toBeGreaterThan(20);
    expect(halos).toHaveLength(lit.length);
    halos.forEach((halo, i) => {
      const { x, y, r, alpha } = lit[i] as Circle;
      expect(halo.x).toBeCloseTo(x, 10);
      expect(halo.y).toBeCloseTo(y, 10);
      // Five times the speck, which is itself drawn 1.2 times as large, and 0.28 of its opacity.
      expect(halo.width).toBeCloseTo((r / 1.2) * 10, 10);
      expect(halo.height).toBe(halo.width);
      expect(halo.alpha).toBeCloseTo(alpha * 0.28, 10);
    });
  });

  // Two that meet would add up, and the words over them would fall below 4.5:1.
  it("clears the place of a lit speck before it draws it", () => {
    build();
    const lit = circles.filter(({ colour }) => colour !== colours[0]);
    expect(cleared.length).toBe(new Set(lit.map(placeOf)).size);
    for (const { before, alpha, ...place } of cleared) {
      expect(circles[before]).toMatchObject(place);
      const grey = circles.find(
        (circle) => circle.colour === colours[0] && placeOf(circle) === placeOf(place),
      );
      // As much of what lies there goes as the speck has of light.
      expect(alpha).toBeCloseTo(1 - (grey ? grey.alpha / 0.5 : 0), 1);
    }
  });

  it("takes its strengths from the inks", () => {
    build();
    expect(Math.max(...circles.map(({ alpha }) => alpha))).toBe(0.5);
  });

  it("keeps a plain colour where the canvas can't read the theme's", () => {
    const context = document.createElement("canvas").getContext("2d") as CanvasRenderingContext2D;
    let fill: CanvasRenderingContext2D["fillStyle"] = "";
    Object.defineProperty(context, "fillStyle", {
      get: () => fill,
      set: (value: typeof fill) => {
        if (!String(value).startsWith("rgb")) fill = value;
      },
    });
    build();
    expect(circles).toHaveLength(229);
    const plain = ["#0c0f16", "#3a6bf5", "#ff6f57", "#f3d13c"];
    expect(circles.filter(({ colour }) => !plain.includes(colour))).toEqual([]);
  });

  it.each([
    [320, 560, 0.5, 41],
    [320, 560, 1, 81],
    [320, 560, 2, 163],
    [960, 480, 0.5, 105],
    [960, 480, 1, 209],
    [960, 480, 2, 419],
    [1440, 800, 0.5, 250],
    [1440, 800, 1, 500],
    [1440, 800, 2, 500],
    [1920, 1080, 0.5, 250],
    [100, 60, 0.5, 12],
    [100, 60, 1, 12],
    [100, 60, 2, 12],
  ])("has in a box of %i × %i, at density %s, %i specks", (width, height, density, count) => {
    Object.assign(box, { width, height });
    build({ density });
    expect(places().size).toBe(count);
  });

  it("draws nothing in an empty box", () => {
    Object.assign(box, { width: 0, height: 0 });
    const { root } = build({ still: false });
    play(1);
    expect(pictures).toBe(0);
    resizeTo(root, 960, 480);
    expect(pictures).toBe(1);
  });

  it("comes back unchanged from an empty box, as in print", () => {
    const { root } = build({ still: false });
    play(2);
    const before = places();
    const drawn = pictures;
    resizeTo(root, 0, 0);
    play(1);
    expect(pictures).toBe(drawn);
    resizeTo(root, 960, 480);
    expect(pictures).toBe(drawn + 1);
    expect(places()).toEqual(before);
  });

  it("shows a turned phone what a fresh load would show", () => {
    Object.assign(box, { width: 320, height: 560 });
    const { root } = build();
    resizeTo(root, 960, 480);
    expect(circles).toHaveLength(229);
  });

  it("draws nothing when it is told of the size it has", () => {
    const { root } = build();
    triggerResize(root);
    window.dispatchEvent(new Event("resize"));
    expect(pictures).toBe(1);
  });

  it.each([
    [3, 960, 480, 1920, 960],
    [2, 2000, 8000, 1414, 5657],
  ])(
    "is as sharp as the screen, up to twice, and never huge: %i, %i × %i",
    (ratio, width, height, across, down) => {
      vi.stubGlobal("devicePixelRatio", ratio);
      Object.assign(box, { width, height });
      const { canvas } = build();
      expect([canvas.width, canvas.height]).toEqual([across, down]);
    },
  );

  it.each([
    ["a resize of the window", () => window.dispatchEvent(new Event("resize"))],
    ["the next picture", () => field?.advance(0.05)],
  ])("sees another screen at %s, though its box stays", (_, happens) => {
    vi.stubGlobal("devicePixelRatio", 1);
    const { canvas } = build({ still: false });
    expect(canvas.width).toBe(960);
    vi.stubGlobal("devicePixelRatio", 2);
    happens();
    expect([canvas.width, canvas.height]).toEqual([1920, 960]);
  });

  it("draws 30 pictures a second", () => {
    build({ still: false });
    for (let i = 0; i < 8; i++) field?.advance(0.016);
    expect(pictures).toBe(1 + 4);
  });

  it.each([1, 3])("moves each speck at its own pace, times speed %i", (speed) => {
    build({ still: false, speed });
    field?.advance(0.05);
    for (let i = 0; i < 36; i++) {
      const { u, v, pace } = speck(i);
      const moved = Math.min(...circles.map(({ x, y }) => Math.hypot(x - u * 960, y - v * 480)));
      expect(moved).toBeCloseTo(pace * 0.05 * speed, 3);
    }
  });

  it("lets each speck wander off its heading", () => {
    build({ still: false });
    play(5);
    let inside = 0;
    for (let i = 0; i < 36; i++) {
      const { u, v, angle, phase, pace } = speck(i);
      // In 5 s none of these reaches an edge.
      if (Math.abs(u - 0.5) > 0.4 || Math.abs(v - 0.5) > 0.4) continue;
      inside++;
      let [x, y] = [u * 960, v * 480];
      for (let step = 1; step <= 100; step++) {
        const heading = angle + 0.5 * Math.sin(0.3 * step * 0.05 + phase);
        x += Math.cos(heading) * pace * 0.05;
        y += Math.sin(heading) * pace * 0.05;
      }
      const off = Math.min(...circles.map((circle) => Math.hypot(circle.x - x, circle.y - y)));
      expect(off).toBeCloseTo(0, 6);
    }
    expect(inside).toBeGreaterThan(10);
  });

  it("brings a speck back on the other side", () => {
    build({ still: false });
    // In long steps: only the way they have come matters here.
    for (let second = 0; second < 300; second++) field?.advance(1);
    expect(places().size).toBe(209);
    for (const { x, y } of circles) {
      expect(Math.abs(x / 960 - 0.5)).toBeLessThanOrEqual(0.521);
      expect(Math.abs(y / 480 - 0.5)).toBeLessThanOrEqual(0.521);
    }
  });

  // Cooling counts real seconds, so a slower light changes nothing here.
  it.each([1, 0.25])("cools through the three lights in six seconds, at speed %s", (speed) => {
    const { section } = build({ still: false, interactive: true, density: 2, speed });
    /** The colours, by their place in the list, of the specks around the point (240, 240). */
    const near = () => [
      ...new Set(
        circles
          .filter(({ x, y }) => Math.hypot(x - 240, y - 240) < 40)
          .map(({ colour }) => colours.indexOf(colour)),
      ),
    ];
    move(section, 240, 240);
    play(3);
    expect(near()).toEqual([1]);
    move(section, 900, 240);
    play(1);
    expect(near()).toEqual([1]);
    play(2);
    expect(near()).toEqual([2]);
    play(2);
    expect(near()).toEqual([3]);
    play(2);
    expect(near()).toEqual([0]);
  });

  it("warms a cold speck by a third of the way in a twentieth of a second", () => {
    const following = { still: false, interactive: true };
    const { section } = build({ ...following, density: 0.5 });
    move(section, 480, 240);
    play(2);
    // More specks, all of them cold and in full view.
    field?.set({ ...still, interactive: true, density: 2 });
    field?.set({ ...still, ...following, density: 2 });
    field?.advance(0.05);
    const near = circles.filter(({ x, y }) => Math.hypot(x - 480, y - 240) < 70);
    const inks = shade(1 - Math.exp(-8 * 0.05));
    // Between the second colour and the third. The first is for those that were there before.
    for (const light of [1, 2]) {
      const some = near.filter(({ colour }) => colour === colours[light + 1]);
      expect(some.length).toBeGreaterThan(2);
      for (const { alpha } of some) expect(alpha).toBeCloseTo((inks[light] ?? 0) * 0.5, 6);
    }
  });

  it("fades new specks in", () => {
    const { root } = build({ still: false });
    const unseen = () => circles.filter(({ alpha }) => alpha === 0);
    expect(new Set(circles.filter(({ alpha }) => alpha > 0).map(placeOf)).size).toBe(36);
    play(0.85);
    expect(unseen()).toEqual([]);
    play(2);
    resizeTo(root, 1440, 800);
    expect(unseen()).toHaveLength(291);
    field?.set({ ...still });
    expect(unseen()).toEqual([]);
  });

  it("drops the last numbers first", () => {
    const { root } = build();
    resizeTo(root, 320, 560);
    const first = Array.from({ length: 81 }, (_, i) => {
      const { u, v } = speck(i);
      return placeOf({ x: u * 320, y: v * 560 });
    });
    expect(places()).toEqual(new Set(first));
  });

  it("holds still, and goes on from there", () => {
    build({ still: false });
    play(2);
    const before = places();
    field?.set({ ...still });
    expect(places()).toEqual(before);
    const held = circles.map(({ x, y }) => ({ x, y }));
    field?.set({ ...still, still: false });
    field?.advance(0.05);
    for (const { x, y } of circles) {
      const moved = Math.min(...held.map((from) => Math.hypot(x - from.x, y - from.y)));
      expect(moved).toBeLessThanOrEqual(0.5);
    }
  });

  it("wanders by itself", () => {
    const { light } = build({ still: false });
    play(20);
    const [x, y, size] = lamp(light);
    const u = 0.5 + 0.36 * Math.cos(0.3 * 20 - 0.982);
    const v = 0.48 + 0.3 * Math.sin(0.46 * 20 - 0.485);
    expect(Math.hypot(x - (u - 0.7) * 960, y - (v - 0.34) * 480)).toBeLessThan(60);
    expect(size).toBe(1);
  });

  it.each(["mouse", "pen"])("follows a %s", (pointerType) => {
    const { section, light } = build({ still: false, interactive: true });
    move(section, 96, 432, pointerType);
    play(2);
    const [x, y, size] = lamp(light);
    expect(Math.abs(x + 576)).toBeLessThan(1);
    expect(Math.abs(y - 268.8)).toBeLessThan(1);
    expect(size).toBeCloseTo(0.6, 2);
  });

  it("doesn't follow a finger", () => {
    const alone = build({ still: false, interactive: true });
    play(2);
    const expected = lamp(alone.light);
    field?.destroy();
    const { section, light } = build({ still: false, interactive: true });
    move(section, 96, 432, "touch");
    play(2);
    expect(lamp(light)).toEqual(expected);
  });

  it.each([
    ["the page", () => window.dispatchEvent(new Event("scroll"))],
    // It doesn't bubble.
    ["a panel", () => document.body.dispatchEvent(new Event("scroll"))],
  ])("reads the box once, and again after a scroll of %s", (_, scroll) => {
    const { section, light } = build({ still: false, interactive: true });
    const read = vi.mocked(Element.prototype.getBoundingClientRect);
    read.mockClear();
    move(section, 96, 432);
    play(1);
    move(section, 96, 432);
    play(1);
    expect(read).toHaveBeenCalledTimes(1);
    box.top = -40;
    scroll();
    play(2);
    const [x, y] = lamp(light);
    expect(Math.abs(x + 576)).toBeLessThan(1);
    expect(Math.abs(y - 308.8)).toBeLessThan(1);
    expect(read).toHaveBeenCalledTimes(2);
  });

  it("stays under a pointer that rests while the section changes its size", () => {
    const { section, root, light } = build({ still: false, interactive: true });
    move(section, 288, 240);
    play(2);
    box.left = 200;
    resizeTo(root, 640, 480);
    play(2);
    const [x, y] = lamp(light);
    // Its CSS puts it at 70% and 34% of the section. The rest is what it was moved by.
    expect(Math.abs(200 + 0.7 * 640 + x - 288)).toBeLessThan(1);
    expect(Math.abs(0.34 * 480 + y - 240)).toBeLessThan(1);
  });

  it("goes back to its own way when the section is scrolled from under the pointer", () => {
    const { section, light } = build({ still: false, interactive: true });
    move(section, 96, 432);
    play(2);
    box.top = -2000;
    window.dispatchEvent(new Event("scroll"));
    play(3);
    expect(lamp(light)[2]).toBeGreaterThan(0.99);
  });

  it("lets go when the pointer leaves", () => {
    const { section, light } = build({ still: false, interactive: true });
    move(section, 96, 432);
    play(2);
    section.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" }));
    play(2);
    expect(lamp(light)[2]).toBeGreaterThan(0.99);
  });

  it("lets go when interactive is turned off, and hears no pointer after that", () => {
    const { section, light } = build({ still: false, interactive: true });
    move(section, 96, 432);
    play(2);
    field?.set({ ...still, still: false });
    move(section, 96, 432);
    play(2);
    expect(lamp(light)[2]).toBeGreaterThan(0.99);
  });

  it("looks at a theme change on the next frame", async () => {
    vi.useFakeTimers();
    const { section, inks } = build();
    (inks[0] as HTMLElement).style.color = "rgb(240, 240, 245)";
    section.className = "dark";
    await vi.advanceTimersByTimeAsync(17);
    expect(pictures).toBe(2);
    expect(calls.get("createRadialGradient")).toBe(6);
    expect(circles.some(({ colour }) => colour === "rgb(240, 240, 245)")).toBe(true);
  });

  it("makes no new halos for an ancestor that moves", async () => {
    vi.useFakeTimers();
    const { section } = build();
    const read = vi.spyOn(window, "getComputedStyle");
    for (let i = 0; i < 60; i++) {
      section.style.setProperty("--x", String(i));
      await vi.advanceTimersByTimeAsync(16);
    }
    // Four inks, and four looks in this second, or one more.
    expect(read.mock.calls.length).toBeGreaterThanOrEqual(16);
    expect(read.mock.calls.length).toBeLessThanOrEqual(20);
    expect(calls.get("createRadialGradient")).toBe(3);
    expect(pictures).toBe(1);
  });

  it("ends when it is destroyed", async () => {
    vi.useFakeTimers();
    const added = vi.spyOn(HTMLElement.prototype, "addEventListener");
    const removed = vi.spyOn(HTMLElement.prototype, "removeEventListener");
    const { section, root } = build({ still: false, interactive: true });
    const drawn = pictures;
    // One look is due on the next frame.
    section.className = "one";
    await vi.advanceTimersByTimeAsync(0);
    field?.destroy();
    const on = (spy: typeof added | typeof removed) =>
      spy.mock.calls
        .filter((_, i) => spy.mock.contexts[i] === section)
        .map(([type, listener]) => [type, listener]);
    expect(on(added).length).toBeGreaterThan(0);
    expect(on(removed)).toEqual(on(added));
    expect(MockResizeObserver.instances.size).toBe(0);
    move(section, 96, 432);
    window.dispatchEvent(new Event("scroll"));
    vi.stubGlobal("devicePixelRatio", 2);
    window.dispatchEvent(new Event("resize"));
    resizeTo(root, 500, 500);
    section.className = "dark";
    await vi.advanceTimersByTimeAsync(600);
    expect(pictures).toBe(drawn);
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([
    ["on the next frame", 0],
    ["after a wait", 1],
  ])("takes back the look at the theme that is due %s", async (_, looks) => {
    vi.useFakeTimers();
    const { section } = build();
    const read = vi.spyOn(window, "getComputedStyle");
    if (looks) {
      section.className = "one";
      await vi.advanceTimersByTimeAsync(17);
    }
    expect(read).toHaveBeenCalledTimes(4 * looks);
    section.className = "two";
    await vi.advanceTimersByTimeAsync(0);
    expect(vi.getTimerCount()).toBe(1);
    field?.destroy();
    await vi.advanceTimersByTimeAsync(600);
    expect(read).toHaveBeenCalledTimes(4 * looks);
  });

  it("answers null without a 2D context", () => {
    HTMLCanvasElement.prototype.getContext = () => null;
    build();
    expect(field).toBeNull();
  });

  it("answers null without ResizeObserver", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    build();
    expect(field).toBeNull();
    expect(pictures).toBe(0);
  });
});

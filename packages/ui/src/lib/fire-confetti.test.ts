import { beforeEach, describe, expect, it, vi } from "vitest";
import { countCanvasCalls, setReducedMotion } from "../../test/observers.js";
import { type ConfettiOptions, fireConfetti } from "./fire-confetti.js";

let calls: Map<string, number>;
/** What the last frame drew: where each piece was, and in which colour. */
let drawn: { x: number; y: number; colour: string; alpha: number; shape: string }[];
const canvases = () => [...document.querySelectorAll("canvas")];
const frame = () => vi.advanceTimersByTime(17);
const seconds = (count: number) => vi.advanceTimersByTimeAsync(count * 1000);
/** Whether a promise is fulfilled by now. */
async function isOver(shower: Promise<void>) {
  let over = false;
  void shower.then(() => {
    over = true;
  });
  await Promise.resolve();
  return over;
}
const settle = async () => {
  await vi.runAllTimersAsync();
};
const resizeTo = (width: number, height: number, ratio = 1) => {
  vi.stubGlobal("innerWidth", width);
  vi.stubGlobal("innerHeight", height);
  vi.stubGlobal("devicePixelRatio", ratio);
};

beforeEach(() => {
  vi.useFakeTimers();
  resizeTo(1000, 800);
  calls = countCanvasCalls();
  drawn = [];
  const context = document.createElement("canvas").getContext("2d") as CanvasRenderingContext2D;
  let place = { x: 0, y: 0 };
  let shape = "";
  context.clearRect = () => {
    drawn = [];
  };
  context.setTransform = ((
    _a: number,
    _b: number,
    _c: number,
    _d: number,
    x: number,
    y: number,
  ) => {
    place = { x, y };
    shape = "";
  }) as typeof context.setTransform;
  context.rect = () => {
    shape = "paper";
  };
  context.arc = () => {
    shape = "dot";
  };
  context.lineTo = () => {
    shape = "streamer";
  };
  const note = (colour: unknown) =>
    drawn.push({ ...place, shape, colour: String(colour), alpha: context.globalAlpha });
  context.fill = () => note(context.fillStyle);
  context.stroke = () => {
    if (shape === "streamer") note(context.strokeStyle);
    else calls.set("edge", (calls.get("edge") ?? 0) + 1);
  };
  return async () => {
    await settle();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.body.replaceChildren();
    document.documentElement.removeAttribute("style");
  };
});

describe("fireConfetti", () => {
  it("draws on one canvas for all shots, and takes it away after the last piece", async () => {
    const first = fireConfetti();
    frame();
    const second = fireConfetti({ preset: "sides" });
    const third = fireConfetti({ preset: "fireworks" });
    expect(canvases()).toHaveLength(1);
    const [canvas] = canvases();
    frame();
    // The pieces of the second and the third burst of the fireworks wait for their turn.
    expect(drawn).toHaveLength(90 + 90 + 30);
    await seconds(4.1);
    expect(canvases()).toEqual([]);
    await Promise.all([first, second, third]);

    void fireConfetti();
    expect(canvases()).toHaveLength(1);
    expect(canvases()[0]).not.toBe(canvas);
  });

  it("is hidden from assistive tech, and lets every press through", () => {
    void fireConfetti();
    const [canvas] = canvases();
    expect(canvas).toHaveAttribute("aria-hidden", "true");
    expect(canvas).toHaveStyle({ pointerEvents: "none", position: "fixed" });
    expect(canvas?.style.zIndex).toBe("var(--glowyx-layer-top, 2147483647)");
  });

  it("has a promise for each shot", async () => {
    const burst = fireConfetti();
    const rain = fireConfetti({ preset: "rain", duration: 5 });
    await seconds(3.8);
    expect(await isOver(burst)).toBe(true);
    expect(await isOver(rain)).toBe(false);
    await seconds(1.3);
    expect(await isOver(rain)).toBe(true);
  });

  it.each<[ConfettiOptions, number]>([
    [{ preset: "burst" }, 4],
    [{ preset: "sides" }, 4],
    [{ preset: "fireworks" }, 4],
    [{ preset: "rain" }, 4],
    [{ preset: "rain", duration: 60 }, 5],
    [{ preset: "rain", duration: 0 }, 1],
    [{ preset: "rain", duration: Number.NaN }, 4],
  ])("ends in time: %o in %d seconds", async (options, most) => {
    const shower = fireConfetti({ ...options, count: 400 });
    await seconds(most + 0.05);
    expect(await isOver(shower)).toBe(true);
  });

  it("takes two shots of one thing in one frame for one", async () => {
    const first = fireConfetti({ from: { x: 0.2, y: 0.2 } });
    expect(fireConfetti({ from: { x: 0.2, y: 0.2 } })).toBe(first);
    // From another place it is another one.
    expect(fireConfetti({ from: { x: 0.8, y: 0.2 } })).not.toBe(first);
    frame();
    expect(drawn).toHaveLength(180);
    void fireConfetti({ from: { x: 0.2, y: 0.2 } });
    frame();
    expect(drawn).toHaveLength(270);
  });

  it("never has more than 400 pieces, whoever sent them", async () => {
    void fireConfetti({ count: 5000 });
    expect(await isOver(fireConfetti({ preset: "sides" }))).toBe(true);
    frame();
    expect(drawn).toHaveLength(400);
    await settle();
    void fireConfetti({ count: 300 });
    void fireConfetti({ preset: "sides", count: 300 });
    frame();
    expect(drawn).toHaveLength(400);
  });

  it.each([0, -5, 0.2])("sends nothing for a count of %d", async (count) => {
    expect(await isOver(fireConfetti({ count }))).toBe(true);
    expect(canvases()).toEqual([]);
  });

  it("begins at the element, at a ref's, at a place, or in the middle", async () => {
    const button = document.body.appendChild(document.createElement("button"));
    vi.spyOn(button, "getBoundingClientRect").mockReturnValue(new DOMRect(90, 190, 20, 20));
    const beginning = async (from: ConfettiOptions["from"]) => {
      void fireConfetti({ from, count: 1 });
      frame();
      const [piece] = drawn;
      await settle();
      // To the next hundred: chance has moved it a little by now.
      return [piece?.x ?? 0, piece?.y ?? 0].map((side) => Math.round(side / 100) * 100);
    };
    expect(await beginning(button)).toEqual([100, 200]);
    expect(await beginning({ current: button })).toEqual([100, 200]);
    expect(await beginning({ x: 0.9, y: 0.25 })).toEqual([900, 200]);
    expect(await beginning({ x: 7, y: Number.NaN })).toEqual([1000, 400]);
    expect(await beginning(undefined)).toEqual([500, 400]);
    expect(await beginning({ current: null })).toEqual([500, 400]);
    button.remove();
    expect(await beginning(button)).toEqual([500, 400]);
  });

  it("throws the shapes that it is told to, and no streamers in fireworks", async () => {
    const shapesOf = async (options: ConfettiOptions) => {
      void fireConfetti({ count: 200, ...options });
      frame();
      const found = [...new Set(drawn.map(({ shape }) => shape))].sort();
      await settle();
      return found;
    };
    expect(await shapesOf({})).toEqual(["dot", "paper", "streamer"]);
    expect(await shapesOf({ shapes: [] })).toEqual(["dot", "paper", "streamer"]);
    expect(await shapesOf({ shapes: ["dot"] })).toEqual(["dot"]);
    expect(await shapesOf({ preset: "fireworks" })).toEqual(["dot", "paper"]);
    expect(await shapesOf({ preset: "fireworks", shapes: ["streamer"] })).toEqual(["paper"]);
  });

  it("reads the colours at the shot, so that the next one has a new theme's", async () => {
    const coloursOf = async (options?: ConfettiOptions) => {
      void fireConfetti(options);
      frame();
      const found = new Set(drawn.map(({ colour }) => colour));
      await settle();
      return found;
    };
    const root = document.documentElement;
    root.style.setProperty("--brand", "rgb(1, 2, 3)");
    expect(await coloursOf({ colors: ["var(--brand)"] })).toContain("rgb(1, 2, 3)");
    root.style.setProperty("--brand", "rgb(4, 5, 6)");
    const later = await coloursOf({ colors: ["var(--brand)"] });
    expect(later).toContain("rgb(4, 5, 6)");
    expect(later).not.toContain("rgb(1, 2, 3)");
    expect((await coloursOf()).size).toBeGreaterThanOrEqual(5);
  });

  it("catches light on the edges in a dark theme alone", async () => {
    void fireConfetti({ shapes: ["paper"] });
    frame();
    expect(calls.get("edge")).toBeUndefined();
    await settle();
    document.documentElement.style.setProperty("--glow-dark", "1");
    void fireConfetti({ shapes: ["paper"] });
    frame();
    expect(calls.get("edge")).toBe(90);
  });

  it("draws nothing with reduced motion, and says that it is over", async () => {
    setReducedMotion(true);
    expect(await isOver(fireConfetti())).toBe(true);
    expect(canvases()).toEqual([]);
  });

  it("stops when reduced motion is asked for in mid-shower", async () => {
    const shower = fireConfetti();
    frame();
    setReducedMotion(true);
    frame();
    expect(await isOver(shower)).toBe(true);
    expect(canvases()).toEqual([]);
  });

  it("drops the rest when the tab is hidden, and begins none there", async () => {
    const shower = fireConfetti();
    frame();
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(await isOver(shower)).toBe(true);
    expect(canvases()).toEqual([]);
    expect(await isOver(fireConfetti())).toBe(true);
    expect(canvases()).toEqual([]);
    hidden.mockReturnValue(false);
    void fireConfetti();
    expect(canvases()).toHaveLength(1);
  });

  it("keeps the pieces in proportion when the window changes its size", () => {
    void fireConfetti({ from: { x: 0.5, y: 0.5 }, count: 40 });
    vi.advanceTimersByTime(500);
    const before = drawn;
    resizeTo(500, 1600);
    // The same moment again: only the size has changed.
    frame();
    for (const [i, { x, y }] of drawn.entries()) {
      expect(Math.abs(x * 2 - (before[i]?.x ?? 0))).toBeLessThan(40);
      expect(Math.abs(y / 2 - (before[i]?.y ?? 0))).toBeLessThan(40);
    }
    expect(canvases()[0]).toMatchObject({ width: 500, height: 1600 });
  });

  it("draws with two pixels for one at most", () => {
    resizeTo(1000, 800, 3);
    void fireConfetti();
    frame();
    expect(canvases()[0]).toMatchObject({ width: 2000, height: 1600 });
  });

  it("goes by the time, not by the frames", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.3);
    const placeAt = async (steps: number[]) => {
      void fireConfetti({ count: 1 });
      for (const step of steps) vi.advanceTimersByTime(step);
      const [piece] = drawn;
      await settle();
      return [Math.round(piece?.x ?? 0), Math.round(piece?.y ?? 0)];
    };
    const often = await placeAt(Array.from({ length: 60 }, () => 16));
    expect(await placeAt([960])).toEqual(often);
  });

  it("fades each piece at its end", async () => {
    void fireConfetti({ count: 1 });
    frame();
    expect(drawn[0]?.alpha).toBe(1);
    let last = 1;
    while (drawn.length > 0) {
      last = drawn[0]?.alpha ?? 0;
      vi.advanceTimersByTime(16);
    }
    expect(last).toBeLessThan(0.05);
  });

  it("goes above a dialog of the browser's own with each shot", async () => {
    const order: string[] = [];
    Object.assign(HTMLElement.prototype, {
      showPopover: () => order.push("show"),
      hidePopover: () => order.push("hide"),
    });
    try {
      void fireConfetti();
      // Not yet: the dialog that the same press opens comes first.
      expect(order).toEqual([]);
      frame();
      frame();
      expect(order).toEqual(["show"]);
      void fireConfetti();
      frame();
      expect(order).toEqual(["show", "hide", "show"]);
    } finally {
      Reflect.deleteProperty(HTMLElement.prototype, "showPopover");
      Reflect.deleteProperty(HTMLElement.prototype, "hidePopover");
    }
  });

  it("comes back when somebody has emptied the page", () => {
    void fireConfetti();
    document.body.replaceChildren();
    void fireConfetti({ preset: "sides" });
    frame();
    expect(canvases()).toHaveLength(1);
  });

  it("does nothing where there is no canvas to draw on", async () => {
    HTMLCanvasElement.prototype.getContext = () => null;
    expect(await isOver(fireConfetti())).toBe(true);
    expect(canvases()).toEqual([]);
  });

  it("does nothing on a server", async () => {
    vi.stubGlobal("document", undefined);
    const shower = fireConfetti();
    vi.unstubAllGlobals();
    expect(await isOver(shower)).toBe(true);
    expect(canvases()).toEqual([]);
  });
});

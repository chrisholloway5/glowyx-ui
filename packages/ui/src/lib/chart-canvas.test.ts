import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type CanvasPointStyle,
  drawPoints,
  findPoint,
  resolveChartColor,
  watchChartCanvas,
} from "./chart-canvas.js";

// The pictures themselves, the colours and the time they take are in e2e/items/chart-canvas.spec.ts.

const size = { width: 200, height: 100 };
const blue: CanvasPointStyle = { color: "blue" };

/** A context that notes what it is told, with the colour and the strength of the moment. */
function recorder() {
  const calls: string[] = [];
  const state = { fillStyle: "", strokeStyle: "", globalAlpha: 1, lineWidth: 1, lineJoin: "" };
  const context = Object.assign(state, {
    setTransform: () => {},
    clearRect: (...box: number[]) => calls.push(`clear ${box.join(" ")}`),
    beginPath: () => {},
    arc: (x: number, y: number, r: number) => calls.push(`arc ${x} ${y} ${r}`),
    fill: () => calls.push(`fill ${state.fillStyle} ${state.globalAlpha}`),
    stroke: () => calls.push(`stroke ${state.strokeStyle} ${state.lineWidth}`),
  });
  return { calls, context: context as unknown as CanvasRenderingContext2D };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("drawPoints", () => {
  it("clears the canvas and draws the points in their order, each at its place and size", () => {
    const { calls, context } = recorder();
    const points = [
      { x: 50, y: 50, series: 0, size: 20 },
      { x: 10, y: 20, series: 0 },
    ];
    drawPoints(context, points, { size, styles: [blue] });
    expect(calls).toEqual([
      "clear 0 0 200 100",
      "arc 100 50 10",
      "fill blue 1",
      "arc 20 20 4",
      "fill blue 1",
    ]);
  });

  it("leaves out points without a place, outside of the plot, and of a series without a style", () => {
    const { calls, context } = recorder();
    const points = [
      { x: Number.NaN, y: 50, series: 0 },
      { x: 50, y: 160, series: 0 },
      { x: 50, y: 50, series: 1 },
      { x: 50, y: 50, series: 2 },
      { x: 50, y: 50, series: 0, size: 0 },
    ];
    drawPoints(context, points, { size, styles: [blue, null] });
    expect(calls).toEqual(["clear 0 0 200 100"]);
  });

  it("keeps full points apart by an edge, and lets soft ones show what is behind", () => {
    const { calls, context } = recorder();
    const styles: CanvasPointStyle[] = [
      blue,
      { color: "red", fill: "soft", opacity: 0.5 },
      { color: "green", fill: "ring" },
    ];
    const points = [0, 1, 2].map((series) => ({ x: 50, y: 50, series }));
    drawPoints(context, points, { size, styles, surface: "white" });
    expect(calls.slice(1)).toEqual([
      "arc 100 50 4",
      "stroke white 2",
      "fill blue 1",
      "arc 100 50 3.5",
      "fill red 0.225",
      "stroke red 1",
      "arc 100 50 3",
      "fill white 1",
      "stroke green 2",
    ]);
    // What the chart draws next isn't faded.
    expect(context.globalAlpha).toBe(1);
  });

  it("draws each look of many points once, and stamps it on whole dots of the screen", () => {
    const { context } = recorder();
    const { calls, context: own } = recorder();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(own as never);
    const drawImage = vi.fn();
    Object.assign(context, { canvas: document.createElement("canvas"), drawImage });
    const points = Array.from({ length: 1000 }, (_, i) => ({
      x: i / 10,
      y: 50,
      series: i % 2,
      size: 8 + (i % 4) / 10,
    }));
    drawPoints(context, points, { size, styles: [blue, { color: "red" }], pixelRatio: 2 });
    // 8 and 8.2, 8.1 and 8.3 to half a pixel: 8, 8, 8, 8.5.
    expect(calls.filter((call) => call.startsWith("fill"))).toEqual([
      "fill blue 1",
      "fill red 1",
      "fill red 1",
    ]);
    expect(drawImage).toHaveBeenCalledTimes(1000);
    expect(drawImage.mock.calls[333]?.slice(5)).toEqual([133 - 12, 100 - 12, 24, 24]);
  });

  it("lays many looks beside each other, on sheets that a phone can still show", () => {
    const { context } = recorder();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(recorder().context);
    const drawImage = vi.fn();
    Object.assign(context, { canvas: document.createElement("canvas"), drawImage });
    const points = Array.from({ length: 600 }, (_, i) => ({
      x: 50,
      y: 50,
      series: 0,
      size: i / 2,
    }));
    drawPoints(context, points, { size, styles: [blue], pixelRatio: 2 });
    type Box = readonly [left: number, top: number, across: number, down: number];
    const taken = new Map<HTMLCanvasElement, Box[]>();
    for (const [sheet, left, top, across, down] of drawImage.mock.calls) {
      const others = taken.get(sheet) ?? [];
      expect(left + across).toBeLessThanOrEqual(sheet.width);
      expect(top + down).toBeLessThanOrEqual(sheet.height);
      const isFree = ([x, y, w, h]: Box) =>
        x + w <= left || left + across <= x || y + h <= top || top + down <= y;
      expect(others.every(isFree)).toBe(true);
      taken.set(sheet, [...others, [left, top, across, down]]);
    }
    // The point without a size isn't drawn.
    expect([...taken.values()].flat()).toHaveLength(599);
    for (const { width, height } of taken.keys()) {
      expect(Math.max(width, height)).toBeLessThanOrEqual(2048);
    }
  });
});

describe("findPoint", () => {
  const at = (x: number, y: number) => ({ x, y, ...size });

  it("finds the same point as a search through all 10,000", () => {
    let seed = 7;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const points = Array.from({ length: 10_000 }, () => ({ x: random() * 100, y: random() * 100 }));
    for (let i = 0; i < 20; i++) {
      const pointer = at(random() * 200, random() * 100);
      const away = points.map(({ x, y }) => Math.hypot(x * 2 - pointer.x, y - pointer.y));
      expect(findPoint(points, pointer)).toBe(away.indexOf(Math.min(...away)));
    }
  });

  it("answers null further away than the reach, and also for a plot without a size", () => {
    const points = [{ x: 50, y: 50 }];
    expect(findPoint(points, at(124, 50))).toBe(0);
    expect(findPoint(points, at(125, 50))).toBeNull();
    // A wider reach than the one before needs larger cells.
    expect(findPoint(points, at(160, 50), 60)).toBe(0);
    expect(findPoint(points, at(160, 50), 10)).toBeNull();
    expect(findPoint([], at(1, 1))).toBeNull();
    expect(findPoint(points, { x: 0, y: 0, width: 0, height: 0 })).toBeNull();
  });

  it("means the point in front where several lie under the pointer, and measures to their edge", () => {
    const points = [
      { x: 50, y: 50, size: 60 },
      { x: 60, y: 50, size: 10 },
      { x: 95, y: 50, size: 4 },
      { x: Number.NaN, y: 50 },
    ];
    expect(findPoint(points, at(122, 50))).toBe(1);
    expect(findPoint(points, at(90, 50))).toBe(0);
    // 40px from the middle of the large one, which is 10px from its edge.
    expect(findPoint(points, at(60, 50))).toBe(0);
  });

  it("follows the plot to another size", () => {
    const points = [{ x: 50, y: 50 }];
    expect(findPoint(points, { x: 100, y: 50, width: 200, height: 100 })).toBe(0);
    expect(findPoint(points, { x: 100, y: 50, width: 800, height: 400 })).toBeNull();
    expect(findPoint(points, { x: 400, y: 200, width: 800, height: 400 })).toBe(0);
  });
});

describe("resolveChartColor", () => {
  it("answers with the colour at the element, and leaves nothing behind", () => {
    const box = document.body.appendChild(document.createElement("div"));
    box.style.color = "rgb(1, 2, 3)";
    expect(resolveChartColor(box, "currentColor")).toBe("rgb(1, 2, 3)");
    expect(resolveChartColor(box, "rgb(9, 8, 7)")).toBe("rgb(9, 8, 7)");
    expect(box.childNodes).toHaveLength(0);
  });
});

describe("watchChartCanvas", () => {
  const canvasOf = () => {
    const canvas = document.body.appendChild(document.createElement("canvas"));
    Object.defineProperty(canvas, "clientWidth", { value: 200, configurable: true });
    Object.defineProperty(canvas, "clientHeight", { value: 100, configurable: true });
    return canvas;
  };

  it("answers null without a context, so that the points stay in the page", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const draw = vi.fn();
    expect(watchChartCanvas(canvasOf(), draw)).toBeNull();
    expect(draw).not.toHaveBeenCalled();
  });

  it("draws at once, at no more than twice the pixels, again when asked, and for paper", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({} as never);
    vi.stubGlobal("devicePixelRatio", 3);
    const canvas = canvasOf();
    const draw = vi.fn();
    const watch = watchChartCanvas(canvas, draw);
    expect(draw).toHaveBeenCalledTimes(1);
    expect(draw.mock.calls[0]?.[0]).toMatchObject({ size, pixelRatio: 2 });
    expect([canvas.width, canvas.height]).toEqual([400, 200]);

    watch?.redraw();
    expect(draw).toHaveBeenCalledTimes(2);
    // Nothing has changed.
    window.dispatchEvent(new Event("resize"));
    expect(draw).toHaveBeenCalledTimes(2);

    vi.stubGlobal("devicePixelRatio", 1);
    window.dispatchEvent(new Event("resize"));
    expect(canvas.width).toBe(200);
    window.dispatchEvent(new Event("beforeprint"));
    expect(canvas.width).toBe(400);
    window.dispatchEvent(new Event("afterprint"));
    expect(canvas.width).toBe(200);

    watch?.stop();
    draw.mockClear();
    window.dispatchEvent(new Event("beforeprint"));
    expect(draw).not.toHaveBeenCalled();
  });
});

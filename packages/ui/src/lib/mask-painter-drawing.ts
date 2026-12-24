import { ImageExportError, loadBitmap } from "./image-export.js";

export interface MaskSize {
  width: number;
  height: number;
}

export interface MaskBox extends MaskSize {
  x: number;
  y: number;
}

/** Where a stroke went, in pixels of the picture, and how wide it was there. */
export interface MaskPoint {
  x: number;
  y: number;
  width: number;
}

export interface MaskStroke {
  kind: "stroke";
  erase: boolean;
  points: MaskPoint[];
}

/** One thing that somebody did. The mask is all of them, drawn one after the other. */
export type MaskStep =
  | MaskStroke
  | { kind: "box"; erase: boolean; box: MaskBox }
  | { kind: "fill" }
  | { kind: "clear" }
  | { kind: "invert" };

/** What the marked part is in the file. */
export type MaskMark = "white" | "black" | "transparent";

export interface MaskFile extends MaskSize {
  /** A PNG. */
  blob: Blob;
  /** Whether the picture has more pixels than a canvas can hold, so that this has fewer than it. */
  reduced: boolean;
}

/** How much is marked. */
export interface MaskState {
  empty: boolean;
  /** From 0 to 1. */
  coverage: number;
  canUndo: boolean;
  canRedo: boolean;
}

/** An iPhone draws nothing, and says nothing, above about 16.7 million pixels. */
const MOST_PIXELS = 16_000_000;
/** The mask on the screen: enough to look sharp, and small enough to be drawn at every move. */
const SHOWN_PIXELS = 4_000_000;
/**
 * The one that is read after every change, to count what is marked and to find its outline. Small lines
 * still leave a trace on it, since their edges are soft.
 */
const READ_PIXELS = 500_000;
/** What reading it may take during a stroke, in ms. Where it takes longer, the outline waits for the end. */
const QUICK = 12;
/** How many pixels are read in one go: a few milliseconds. */
const SLICE = 500_000;

interface Layer {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
}

function layerOf({ width, height }: MaskSize, pixels: number, read = false): Layer {
  const scale = Math.min(1, Math.sqrt(pixels / (width * height)));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, scale < 1 ? Math.floor(width * scale) : width);
  canvas.height = Math.max(1, scale < 1 ? Math.floor(height * scale) : height);
  const context = canvas.getContext("2d", { willReadFrequently: read });
  if (!context) throw new ImageExportError("too-large");
  return { canvas, context };
}

/** Gives the memory back now: an iPhone soon runs out of what canvases may take together. */
function free(layer: Layer | null): void {
  if (!layer) return;
  layer.canvas.width = 0;
  layer.canvas.height = 0;
}

/** Draws a stroke, or what has been added to it since its point `from`. */
function drawStroke(context: CanvasRenderingContext2D, { points }: MaskStroke, from = 0): void {
  const first = points[0];
  if (!first) return;
  if (points.length === 1) {
    context.beginPath();
    context.arc(first.x, first.y, first.width / 2, 0, 2 * Math.PI);
    context.fill();
    return;
  }
  context.lineCap = "round";
  context.lineJoin = "round";
  let next = Math.max(1, from);
  while (next < points.length) {
    const start = points[next - 1] as MaskPoint;
    const width = (start.width + (points[next] as MaskPoint).width) / 2;
    context.beginPath();
    context.moveTo(start.x, start.y);
    // One line as long as the width stays the same, as it does with a mouse and a finger.
    do {
      const { x, y } = points[next] as MaskPoint;
      context.lineTo(x, y);
      next++;
    } while (next < points.length && points[next]?.width === width && width === start.width);
    context.lineWidth = width;
    context.stroke();
  }
}

function drawStep(
  context: CanvasRenderingContext2D,
  step: MaskStep,
  { width, height }: MaskSize,
): void {
  if (step.kind === "clear") {
    context.clearRect(0, 0, width, height);
    return;
  }
  const erase = "erase" in step && step.erase;
  // "source-out" leaves white where there was nothing, and nothing where there was something.
  context.globalCompositeOperation =
    step.kind === "invert" ? "source-out" : erase ? "destination-out" : "source-over";
  if (step.kind === "stroke") drawStroke(context, step);
  else if (step.kind === "box") {
    const { x, y, width, height } = step.box;
    context.fillRect(x, y, width, height);
  } else context.fillRect(0, 0, width, height);
  context.globalCompositeOperation = "source-over";
}

/** Draws the whole mask again, in the size of the layer. What was before the last clearing doesn't count. */
function drawAll(
  { canvas, context }: Layer,
  picture: MaskSize,
  base: HTMLCanvasElement | null,
  steps: readonly MaskStep[],
): void {
  context.setTransform(canvas.width / picture.width, 0, 0, canvas.height / picture.height, 0, 0);
  context.fillStyle = "#fff";
  context.strokeStyle = "#fff";
  context.clearRect(0, 0, picture.width, picture.height);
  let from = steps.length - 1;
  while (from >= 0 && steps[from]?.kind !== "clear" && steps[from]?.kind !== "fill") from--;
  if (from < 0 && base) context.drawImage(base, 0, 0, picture.width, picture.height);
  for (const step of steps.slice(Math.max(0, from))) drawStep(context, step, picture);
}

/**
 * Which sides of a cell of four pixels the outline goes between, for each way they can be marked. The
 * corners and the sides are counted clockwise from the top left one. Each line leaves where one goes from
 * a marked corner to one that isn't, so that the line of the next cell begins where this one ends.
 */
const CROSSINGS: readonly (readonly [number, number][])[] = Array.from(
  { length: 16 },
  (_, cell) => {
    const isIn = (corner: number) => ((cell >> (corner % 4)) & 1) === 1;
    const lines: [number, number][] = [];
    for (let side = 0; side < 4; side++) {
      if (!isIn(side) || isIn(side + 1)) continue;
      let end = side + 1;
      while (isIn(end) || !isIn(end + 1)) end++;
      lines.push([side, end % 4]);
    }
    return lines;
  },
);

/**
 * The outline of what is more than half solid, as closed lines: x and y in turn, in pixels of the data.
 * It lies between the pixels, by how solid they are, so that a slanted edge has no steps.
 */
export function traceEdges(data: Uint8ClampedArray, width: number, height: number): number[][] {
  // One more pixel on every side, where nothing is marked: so each line is closed.
  const wide = width + 2;
  const solid = new Uint8Array(wide * (height + 2));
  for (let y = 0, from = 3; y < height; y++) {
    for (let x = 0, to = (y + 1) * wide + 1; x < width; x++, from += 4, to++) {
      solid[to] = data[from] as number;
    }
  }
  /** Each side between two pixels that the outline crosses, with the one it crosses next. */
  const next = new Map<number, number>();
  // A side is known by the pixel it begins at: twice its place, and one more if it goes down.
  const sides = [0, 3, 2 * wide, 1];
  for (let at = 0, last = solid.length - wide - 1; at < last; at++) {
    const cell =
      ((solid[at] as number) >> 7) |
      (((solid[at + 1] as number) >> 7) << 1) |
      (((solid[at + wide + 1] as number) >> 7) << 2) |
      (((solid[at + wide] as number) >> 7) << 3);
    if (cell === 0 || cell === 15) continue;
    for (const [from, to] of CROSSINGS[cell] as [number, number][]) {
      next.set(2 * at + (sides[from] as number), 2 * at + (sides[to] as number));
    }
  }

  const lines: number[][] = [];
  for (const start of next.keys()) {
    const line: number[] = [];
    let side: number | undefined = start;
    while (side !== undefined) {
      const at = side >> 1;
      const isDown = side % 2;
      const one = solid[at] as number;
      const other = solid[at + (isDown ? wide : 1)] as number;
      const part = (127.5 - one) / (other - one);
      const x = (at % wide) - 0.5 + (isDown ? 0 : part);
      const y = Math.floor(at / wide) - 0.5 + (isDown ? part : 0);
      const size = line.length;
      // A point on the straight way between its neighbours says nothing.
      const [x1, y1, x2, y2] = line.slice(-4) as [number, number, number, number];
      if (size >= 4 && Math.abs((x2 - x1) * (y - y1) - (y2 - y1) * (x - x1)) < 0.001) {
        line[size - 2] = x;
        line[size - 1] = y;
      } else line.push(x, y);
      const following: number | undefined = next.get(side);
      next.delete(side);
      side = following;
    }
    lines.push(line);
  }
  return lines;
}

/** Lets the page breathe. Not by a timer: in a tab in the background those wait for a second each. */
const pause = () =>
  new Promise<void>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(null);
  });

/** Goes through the pixels in slices. What `work` leaves in them is written back if it says so. */
async function eachSlice(
  { canvas, context }: Layer,
  work: (data: Uint8ClampedArray) => boolean,
): Promise<void> {
  const rows = Math.max(1, Math.floor(SLICE / canvas.width));
  for (let top = 0; top < canvas.height; top += rows) {
    if (top > 0) await pause();
    const image = context.getImageData(0, top, canvas.width, Math.min(rows, canvas.height - top));
    if (work(image.data)) context.putImageData(image, 0, top);
  }
}

/** Whether a pixel can be seen, and whether it is nearer to white than to black. */
const isSolid = (data: Uint8ClampedArray, at: number) => (data[at + 3] as number) >= 128;
const isLight = (data: Uint8ClampedArray, at: number) =>
  (data[at] as number) + (data[at + 1] as number) + (data[at + 2] as number) >= 383;

/**
 * Reads a mask that somebody else made: white on black, white on nothing, or a picture with see-through
 * parts, where those are marked. What it returns is white where it is marked and see-through elsewhere.
 * Rejects with an `ImageExportError`.
 */
export async function readMask(source: Blob | string): Promise<HTMLCanvasElement> {
  const bitmap = await loadBitmap(source);
  try {
    const layer = layerOf(bitmap, MOST_PIXELS, true);
    layer.context.drawImage(bitmap, 0, 0, layer.canvas.width, layer.canvas.height);
    let [solid, light, all] = [0, 0, 0];
    await eachSlice(layer, (data) => {
      for (let at = 0; at < data.length; at += 4) {
        all++;
        if (!isSolid(data, at)) continue;
        solid++;
        if (isLight(data, at)) light++;
      }
      return false;
    });
    // With see-through parts it is white on nothing only if all that can be seen is white.
    const byLight = solid === all || (solid > 0 && light > solid * 0.95);
    await eachSlice(layer, (data) => {
      for (let at = 0; at < data.length; at += 4) {
        const marked = byLight ? isSolid(data, at) && isLight(data, at) : !isSolid(data, at);
        data.fill(marked ? 255 : 0, at, at + 4);
      }
      return true;
    });
    return layer.canvas;
  } finally {
    bitmap.close();
  }
}

/** The mask itself, outside React: what was done, and how it looks now. */
export function createMask() {
  let picture: MaskSize | null = null;
  let base: HTMLCanvasElement | null = null;
  let steps: MaskStep[] = [];
  /** How many of the steps count. The others have been undone. */
  let done = 0;
  let stroke: MaskStroke | null = null;
  let shown: Layer | null = null;
  /** The same mask, smaller, and in the computer's own memory, where reading it is quick. */
  let small: Layer | null = null;
  let coverage = 0;
  let outline: Path2D | null = null;
  let took = 0;
  /** How much was marked when the stroke began. */
  let before = 0;

  const forEach = (work: (layer: Layer, picture: MaskSize) => void) => {
    if (!picture || !shown || !small) return;
    work(shown, picture);
    work(small, picture);
  };
  /** Finds out how much is marked, and where its edge is. */
  const look = () => {
    if (!picture || !small) return;
    const began = performance.now();
    const { canvas, context } = small;
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    let sum = 0;
    for (let at = 3; at < data.length; at += 4) sum += data[at] as number;
    coverage = sum / 255 / (canvas.width * canvas.height);
    outline = null;
    if (sum > 0) {
      const [across, down] = [picture.width / canvas.width, picture.height / canvas.height];
      outline = new Path2D();
      for (const line of traceEdges(data, canvas.width, canvas.height)) {
        outline.moveTo((line[0] as number) * across, (line[1] as number) * down);
        for (let at = 2; at < line.length; at += 2) {
          outline.lineTo((line[at] as number) * across, (line[at + 1] as number) * down);
        }
        outline.closePath();
      }
    }
    took = performance.now() - began;
  };
  /** A stroke that goes on stays on top of whatever is done meanwhile, by a key or from outside. */
  const drawOngoing = () => {
    const ongoing = stroke;
    if (ongoing) forEach(({ context }, picture) => drawStep(context, ongoing, picture));
  };
  const redraw = () => {
    forEach((layer, picture) => drawAll(layer, picture, base, steps.slice(0, done)));
    drawOngoing();
    look();
  };
  const add = (step: MaskStep) => {
    if (!picture) return;
    steps = [...steps.slice(0, done), step];
    done = steps.length;
    // The stroke is there already, from while it was made.
    if (step !== stroke) {
      forEach(({ context }, picture) => drawStep(context, step, picture));
      drawOngoing();
    }
    look();
  };
  const go = (to: number) => {
    if (to < 0 || to > steps.length) return;
    done = to;
    redraw();
  };

  return {
    /** The mask as it is now, for the screen. */
    canvas: () => shown?.canvas ?? null,
    /** Its edge, in pixels of the picture. `null` where nothing is marked, and while it isn't known. */
    outline: () => outline,
    picture: () => picture,
    isPainting: () => stroke !== null,
    read: (): MaskState => ({
      empty: coverage === 0,
      coverage,
      canUndo: done > 0,
      canRedo: done < steps.length,
    }),
    /** `null` gives the canvases' memory back. What was done is kept. */
    setPicture(size: MaskSize | null) {
      free(shown);
      free(small);
      picture = size;
      stroke = null;
      shown = null;
      small = null;
      try {
        shown = size && layerOf(size, SHOWN_PIXELS);
        small = size && layerOf(size, READ_PIXELS, true);
      } catch {
        // A phone that is out of memory for canvases: the picture still shows, and the page lives on.
      }
      coverage = 0;
      outline = null;
      redraw();
    },
    /** Begins anew, on top of a mask from `readMask` or on nothing. */
    start(from: HTMLCanvasElement | null) {
      base = from;
      steps = [];
      done = 0;
      stroke = null;
      redraw();
    },
    add,
    undo: () => go(done - 1),
    redo: () => go(done + 1),
    beginStroke(erase: boolean, point: MaskPoint) {
      before = coverage;
      const begun: MaskStroke = { kind: "stroke", erase, points: [point] };
      stroke = begun;
      forEach(({ context }, picture) => drawStep(context, begun, picture));
    },
    extendStroke(added: readonly MaskPoint[]) {
      if (!stroke) return;
      const { points, erase } = stroke;
      const from = points.length;
      for (const point of added) {
        const last = points[points.length - 1] as MaskPoint;
        // A hand that rests sends the same place again and again.
        if (Math.hypot(point.x - last.x, point.y - last.y) >= Math.min(1, point.width / 20)) {
          points.push(point);
        }
      }
      if (points.length === from) return;
      const now = stroke;
      forEach(({ context }) => {
        context.globalCompositeOperation = erase ? "destination-out" : "source-over";
        drawStroke(context, now, from);
        context.globalCompositeOperation = "source-over";
      });
    },
    /** Brings the outline up to a stroke that goes on. */
    follow() {
      if (!stroke) return;
      if (took < QUICK) look();
      else outline = null;
    },
    /** Keeps the stroke, or drops it. Says whether something was kept. */
    endStroke(keep: boolean): boolean {
      const ended = stroke;
      const wasEmpty = before === 0;
      if (!ended || !picture) return false;
      const { width, height } = picture;
      const reaches = (at: "x" | "y", size: number) =>
        ended.points.some((point) => point[at] > -point.width / 2) &&
        ended.points.some((point) => point[at] < size + point.width / 2);
      const touches = reaches("x", width) && reaches("y", height);
      // Rubbing where nothing is, or a press beside the picture, is nothing to undo.
      if (keep && touches && !(ended.erase && wasEmpty)) {
        add(ended);
        stroke = null;
        return true;
      }
      stroke = null;
      redraw();
      return false;
    },
    /** The mask in the picture's own size, with hard edges. */
    async toFile(marked: MaskMark = "white"): Promise<MaskFile> {
      if (!picture) throw new ImageExportError("empty");
      const { width, height } = picture;
      const now = steps.slice(0, done);
      const layer = layerOf(picture, MOST_PIXELS, true);
      try {
        drawAll(layer, picture, base, now);
        // What the marked and the other pixels become: how light, and how solid.
        const on = marked === "white" ? [255, 255] : [0, marked === "black" ? 255 : 0];
        const off = marked === "black" ? 255 : 0;
        await eachSlice(layer, (data) => {
          for (let at = 0; at < data.length; at += 4) {
            const isOn = isSolid(data, at);
            data.fill(isOn ? (on[0] as number) : off, at, at + 3);
            data[at + 3] = isOn ? (on[1] as number) : 255;
          }
          return true;
        });
        const { canvas } = layer;
        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((file) =>
            file ? resolve(file) : reject(new ImageExportError("too-large")),
          );
        });
        const reduced = canvas.width < width || canvas.height < height;
        return { blob, width: canvas.width, height: canvas.height, reduced };
      } finally {
        free(layer);
      }
    },
  };
}

export type PaintedMask = ReturnType<typeof createMask>;

/** How long a dash of the outline is, and the gap after it, in CSS pixels. */
const DASH = 5;

/**
 * Draws the mask over the picture, which lies at `at` on the screen: its colour, and a white outline with
 * black dashes, so that it shows on every picture and to people who don't see the colour.
 */
export function showMask(
  context: CanvasRenderingContext2D,
  mask: PaintedMask,
  at: MaskBox,
  color: string,
  /** How many pixels of the screen a CSS pixel has. */
  ratio: number,
  /** How far the dashes have moved, in CSS pixels. */
  moved: number,
): void {
  const canvas = mask.canvas();
  const picture = mask.picture();
  if (!canvas || !picture) return;
  context.globalCompositeOperation = "source-over";
  context.clearRect(0, 0, context.canvas.width, context.canvas.height);
  context.drawImage(canvas, at.x, at.y, at.width, at.height);
  context.globalCompositeOperation = "source-in";
  context.globalAlpha = 0.45;
  context.fillStyle = color;
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);
  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-over";
  const outline = mask.outline();
  if (!outline) return;
  const scale = at.width / picture.width;
  const pixel = ratio / scale;
  context.save();
  context.setTransform(scale, 0, 0, at.height / picture.height, at.x, at.y);
  context.lineJoin = "round";
  context.lineWidth = 1.5 * pixel;
  context.strokeStyle = "#fff";
  context.stroke(outline);
  context.setLineDash([DASH * pixel, DASH * pixel]);
  context.lineDashOffset = (-moved % (2 * DASH)) * pixel;
  context.strokeStyle = "#000";
  context.stroke(outline);
  context.restore();
}

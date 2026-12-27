import type { PlotSize } from "./chart-layout.js";
import { type PointShape, pointShapes } from "./chart-marks.js";

// For charts with more points than a page can hold as elements. Only the points go on a canvas: axes, names, the
// tooltip and the focus stay HTML, and the slider and the table carry the numbers. Nothing here runs on a server, whose
// page shows the first points as elements until a browser takes over.

/** A point as ChartPoints takes it: one list serves both. */
export interface CanvasPoint {
  /** In percent of the plot, from the left and from the top. */
  x: number;
  y: number;
  /** Its diameter in pixels. Default `pointSize`. */
  size?: number | undefined;
  /** Its place in `styles`: that of its series among all of the chart. */
  series: number;
}

export interface CanvasPointStyle {
  /** A colour that a canvas can read: what `resolveChartColor` answers, and never a `var()`. */
  color: string;
  /** Default "circle". */
  shape?: PointShape | undefined;
  /** "soft" lets points behind it show through, "ring" is an outline. Default "solid". */
  fill?: "solid" | "soft" | "ring" | undefined;
  /** For a series that stands back. Default 1. */
  opacity?: number | undefined;
}

export interface DrawPointsOptions {
  /** The plot in CSS pixels. */
  size: PlotSize;
  /** How many of the screen's dots make a pixel. Default 1. */
  pixelRatio?: number | undefined;
  /** One for each series. A point whose series has none, or null, isn't drawn: that is how one is switched off. */
  styles: readonly (CanvasPointStyle | null | undefined)[];
  /** The diameter of points without a size. Default 8. */
  pointSize?: number | undefined;
  /** The colour behind the chart, for the thin edge that keeps points apart. Default none. */
  surface?: string | undefined;
}

/** The shapes of chart-marks lie in a box of 10 by 10. */
const BOX = 10;
/** From this many points on each look is drawn once, and then stamped: that takes a third of the time. */
const MANY = 500;
const paths = new Map<PointShape, Path2D>();

/** One point with its middle at a place in CSS pixels. */
function paint(
  context: CanvasRenderingContext2D,
  { shape = "circle", fill = "solid", color, opacity = 1 }: CanvasPointStyle,
  [x, y, diameter]: readonly [x: number, y: number, diameter: number],
  ratio: number,
  surface: string | undefined,
): void {
  /** What a CSS pixel is in the units of the path. */
  let pixel = 1;
  let path: Path2D | undefined;
  if (shape === "circle") {
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.beginPath();
    // An edge lies half outside of its path. The one around a full point is all outside, and the others all inside.
    const edge = fill === "solid" ? 0 : fill === "soft" ? 0.5 : 1;
    context.arc(x, y, Math.max(0.5, diameter / 2 - edge), 0, 2 * Math.PI);
  } else {
    path = paths.get(shape);
    if (!path) {
      path = new Path2D(pointShapes[shape]);
      paths.set(shape, path);
    }
    pixel = BOX / diameter;
    const dots = ratio / pixel;
    const corner = [x, y].map((middle) => (middle - diameter / 2) * ratio) as [number, number];
    context.setTransform(dots, 0, 0, dots, ...corner);
  }
  const inside = (colour: string, alpha: number) => {
    context.fillStyle = colour;
    context.globalAlpha = alpha;
    if (path) context.fill(path);
    else context.fill();
  };
  const edge = (colour: string, width: number) => {
    context.strokeStyle = colour;
    context.globalAlpha = opacity;
    context.lineJoin = "round";
    context.lineWidth = width * pixel;
    if (path) context.stroke(path);
    else context.stroke();
  };
  if (fill === "solid") {
    // The edge first: the half of it that lies inside is painted over.
    if (surface !== undefined) edge(surface, 2);
    inside(color, opacity);
  } else {
    if (fill === "soft") inside(color, opacity * 0.45);
    else if (surface !== undefined) inside(surface, opacity);
    edge(color, fill === "soft" ? 1 : 2);
  }
}

/** What several points have in common, drawn once: where it lies on its sheet, and how many dots its middle is from there. */
interface Look {
  style: CanvasPointStyle;
  diameter: number;
  middle: number;
  left: number;
  top: number;
  sheet: Sheet;
}

interface Sheet {
  width: number;
  height: number;
  looks: Look[];
  picture?: HTMLCanvasElement | undefined;
}

/** In dots, each way. A phone shows nothing of a canvas that is much larger. */
const SHEET = 2048;

/**
 * Finds a place for each look beside the others, in rows on as few sheets as hold them. On a canvas of their own
 * WebKit took ten times as long: it makes a new start for each picture that isn't the one before.
 */
function createSheets() {
  const sheets: Sheet[] = [];
  let [left, top, row] = [0, 0, 0];
  return {
    sheets,
    add(style: CanvasPointStyle, diameter: number, middle: number): Look {
      const side = 2 * middle;
      let sheet = sheets.at(-1);
      if (left > 0 && left + side > SHEET) [left, top, row] = [0, top + row, 0];
      if (!sheet || (top > 0 && top + side > SHEET)) {
        sheet = { width: 0, height: 0, looks: [] };
        sheets.push(sheet);
        [left, top, row] = [0, 0, 0];
      }
      const look = { style, diameter, middle, left, top, sheet };
      sheet.looks.push(look);
      left += side;
      row = Math.max(row, side);
      sheet.width = Math.max(sheet.width, left);
      sheet.height = Math.max(sheet.height, top + row);
      return look;
    },
  };
}

/**
 * Clears the canvas and draws the points in their order, the last in front. They look as ChartPoints draws them, so that a
 * chart can change from one to the other. The canvas has to be `size` times `pixelRatio` large already.
 */
export function drawPoints(
  context: CanvasRenderingContext2D,
  points: readonly CanvasPoint[],
  { size, pixelRatio = 1, styles, pointSize = 8, surface }: DrawPointsOptions,
): void {
  const { width, height } = size;
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  context.clearRect(0, 0, width, height);

  const { sheets, add } = createSheets();
  const looks = new Map<string, Look>();
  const lookOf = (style: CanvasPointStyle, series: number, diameter: number): Look => {
    // To half a pixel, or a thousand bubbles would have a thousand looks.
    const rounded = Math.max(0.5, Math.round(diameter * 2) / 2);
    const key = `${series} ${rounded}`;
    let look = looks.get(key);
    if (!look) {
      // Room for the edge and for corners that reach out of the box.
      look = add(style, rounded, Math.ceil((rounded / 2 + 2) * pixelRatio));
      looks.set(key, look);
    }
    return look;
  };

  const seen: { at: readonly [x: number, y: number, diameter: number]; look: Look }[] = [];
  for (const point of points) {
    const style = styles[point.series];
    if (!style) continue;
    const x = (point.x / 100) * width;
    const y = (point.y / 100) * height;
    const diameter = point.size ?? pointSize;
    const reach = diameter / 2 + 1;
    // Also what has no place: every comparison with NaN is false.
    if (!(x > -reach && x < width + reach && y > -reach && y < height + reach && diameter > 0)) {
      continue;
    }
    const at = [x, y, diameter] as const;
    if (points.length < MANY) paint(context, style, at, pixelRatio, surface);
    else seen.push({ at, look: lookOf(style, point.series, diameter) });
  }

  for (const sheet of sheets) {
    const picture = context.canvas.ownerDocument.createElement("canvas");
    picture.width = sheet.width;
    picture.height = sheet.height;
    const own = picture.getContext("2d");
    if (!own) continue;
    for (const { style, diameter, middle, left, top } of sheet.looks) {
      const at = [(left + middle) / pixelRatio, (top + middle) / pixelRatio, diameter] as const;
      paint(own, style, at, pixelRatio, surface);
    }
    sheet.picture = picture;
  }
  context.globalAlpha = 1;
  context.setTransform(1, 0, 0, 1, 0, 0);
  for (const { at, look } of seen) {
    const { sheet, left, top, middle } = look;
    if (!sheet.picture) continue;
    const side = 2 * middle;
    // On whole dots, or it would be blurred.
    const x = Math.round(at[0] * pixelRatio) - middle;
    const y = Math.round(at[1] * pixelRatio) - middle;
    context.drawImage(sheet.picture, left, top, side, side, x, y, side, side);
  }
}

interface Cells {
  width: number;
  height: number;
  reach: number;
  /** The side of a cell in pixels, and how many stand beside each other. */
  side: number;
  across: number;
  /** The places in the list of the points of each cell. */
  held: Map<number, number[]>;
}

/** For each list the cells of the last plot it was asked for. They go with the list. */
const grids = new WeakMap<readonly object[], Cells>();

const radiusOf = (point: { size?: number | undefined }) => Math.max(0, (point.size ?? 0) / 2);

function cellsOf(
  points: readonly { x: number; y: number; size?: number | undefined }[],
  { width, height }: PlotSize,
  reach: number,
): Cells {
  const known = grids.get(points);
  // A cell that is larger than need be finds the same point, and only looks at more of them.
  if (known && known.width === width && known.height === height && known.reach >= reach) {
    return known;
  }
  const largest = points.reduce((most, point) => Math.max(most, radiusOf(point)), 0);
  const side = Math.max(8, reach + largest);
  const across = Math.ceil(width / side) + 2;
  const held = new Map<number, number[]>();
  points.forEach(({ x, y }, i) => {
    const column = Math.floor(((x / 100) * width) / side);
    const row = Math.floor(((y / 100) * height) / side);
    if (!Number.isFinite(column) || !Number.isFinite(row)) return;
    const cell = held.get(row * across + column);
    if (cell) cell.push(i);
    else held.set(row * across + column, [i]);
  });
  const cells = { width, height, reach, side, across, held };
  grids.set(points, cells);
  return cells;
}

/**
 * Which of `points` a pointer means: the one under it that was drawn last, or else the nearest within `reach` pixels of its
 * edge. Null when none is that near. The pointer is in pixels of the plot, whose size it brings along, as the cursor of a
 * chart hands it over. The points are sorted into cells at the first call, so keep the list the same between two calls: a
 * new one is sorted again. A point without a `size` counts as its middle.
 */
export function findPoint(
  points: readonly { x: number; y: number; size?: number | undefined }[],
  pointer: { x: number; y: number } & PlotSize,
  reach = 24,
): number | null {
  const { width, height, x, y } = pointer;
  if (!(width > 0 && height > 0)) return null;
  const { side, across, held } = cellsOf(points, { width, height }, reach);
  const column = Math.floor(x / side);
  const row = Math.floor(y / side);
  let nearest: number | null = null;
  let least = reach;
  for (let down = row - 1; down <= row + 1; down++) {
    for (let beside = column - 1; beside <= column + 1; beside++) {
      for (const i of held.get(down * across + beside) ?? []) {
        const point = points[i] as { x: number; y: number; size?: number | undefined };
        const from = Math.hypot((point.x / 100) * width - x, (point.y / 100) * height - y);
        const distance = Math.max(0, from - radiusOf(point));
        if (distance < least || (distance === least && i > (nearest ?? -1))) {
          nearest = i;
          least = distance;
        }
      }
    }
  }
  return nearest;
}

/**
 * What a colour is at a place in the page: a `var()`, `currentColor` or a `color-mix()` as the browser works it out there,
 * which a canvas can't do. In forced colours it answers the system's colour for text.
 */
export function resolveChartColor(element: Element, color: string): string {
  const probe = element.ownerDocument.createElement("span");
  // Without a transition of the app's, or it would answer with a colour that is on its way.
  probe.style.cssText = "position:absolute;visibility:hidden;transition:none";
  probe.style.color = color;
  element.append(probe);
  const resolved = getComputedStyle(probe).color;
  probe.remove();
  return resolved;
}

export interface ChartCanvasView {
  context: CanvasRenderingContext2D;
  /** The canvas in CSS pixels. */
  size: PlotSize;
  pixelRatio: number;
  /** `resolveChartColor` at the canvas. It remembers what was asked, and draws again when one of the answers changes. */
  colorOf: (color: string) => string;
}

export interface ChartCanvasWatch {
  /** Draws again, when the points have changed. */
  redraw: () => void;
  /** Lets go of the canvas. */
  stop: () => void;
}

/** More of the screen's dots than this can't be seen, and take a phone long to fill. */
const MOST_DOTS = 2;

/**
 * Keeps a canvas drawn: at once, in another size, on a screen with other dots, in another mode or theme, and at twice the
 * dots for paper. The canvas takes its size from CSS. Call it in an effect and `stop` when that is over. Null when the
 * browser gives no context: leave the points in the page as elements then.
 */
export function watchChartCanvas(
  canvas: HTMLCanvasElement,
  draw: (view: ChartCanvasView) => void,
): ChartCanvasWatch | null {
  const context = canvas.getContext("2d");
  const window = canvas.ownerDocument.defaultView;
  if (!context || !window) return null;

  const colors = new Map<string, string>();
  const colorOf = (color: string) => {
    const known = colors.get(color);
    if (known !== undefined) return known;
    const resolved = resolveChartColor(canvas, color);
    colors.set(color, resolved);
    return resolved;
  };
  let printing = false;
  let shown = "";
  const redraw = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    const pixelRatio = printing ? MOST_DOTS : Math.min(MOST_DOTS, window.devicePixelRatio || 1);
    shown = `${width} ${height} ${pixelRatio}`;
    const [across, down] = [Math.round(width * pixelRatio), Math.round(height * pixelRatio)];
    // Setting either empties the canvas, also to what it is.
    if (canvas.width !== across) canvas.width = across;
    if (canvas.height !== down) canvas.height = down;
    if (width > 0 && height > 0) draw({ context, size: { width, height }, pixelRatio, colorOf });
  };
  const fit = () => {
    const ratio = Math.min(MOST_DOTS, window.devicePixelRatio || 1);
    if (shown !== `${canvas.clientWidth} ${canvas.clientHeight} ${ratio}`) redraw();
  };

  // No event says that a variable has changed. A mode or a theme nearly always comes with an attribute of an ancestor, so
  // the colours are looked up again then, once for all changes of a frame, and compared.
  let frame = 0;
  const look = () => {
    frame = 0;
    const changed = [...colors].some(
      ([color, before]) => resolveChartColor(canvas, color) !== before,
    );
    if (!changed) return;
    colors.clear();
    redraw();
  };
  const lookSoon = () => {
    frame ||= window.requestAnimationFrame(look);
  };
  const themes = new window.MutationObserver(lookSoon);
  for (let node: Node | null = canvas.parentNode; node; ) {
    if (node.nodeType === 1) themes.observe(node, { attributes: true });
    // Out of a shadow root as well.
    node = node.parentNode ?? (node as ShadowRoot).host ?? null;
  }
  const queries = window.matchMedia
    ? ["(prefers-color-scheme: dark)", "(forced-colors: active)"].map((query) =>
        window.matchMedia(query),
      )
    : [];
  for (const query of queries) query.addEventListener("change", lookSoon);

  const sizes = window.ResizeObserver ? new window.ResizeObserver(fit) : null;
  sizes?.observe(canvas);
  // A window on another screen, or zoomed, gets this event in every browser.
  window.addEventListener("resize", fit);
  const print = (on: boolean) => () => {
    printing = on;
    redraw();
  };
  const [before, after] = [print(true), print(false)];
  window.addEventListener("beforeprint", before);
  window.addEventListener("afterprint", after);
  // The browser takes the memory of a canvas that nobody has seen for long, and says when it is there again.
  canvas.addEventListener("contextrestored", redraw);

  redraw();
  return {
    redraw,
    stop: () => {
      window.cancelAnimationFrame(frame);
      themes.disconnect();
      sizes?.disconnect();
      for (const query of queries) query.removeEventListener("change", lookSoon);
      window.removeEventListener("resize", fit);
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
      canvas.removeEventListener("contextrestored", redraw);
    },
  };
}

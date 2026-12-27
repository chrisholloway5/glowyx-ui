import type { ReactNode } from "react";
import { forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { downloadFile } from "../../lib/download-file.js";
import { encodeQr, type QrLevel, type QrMatrix } from "../../lib/qr-encode.js";
import { QrCodeRefresh } from "./qr-code-refresh.js";
import { Spinner } from "./spinner.js";

type Shape = "square" | "rounded" | "dots";
type Eyes = "square" | "rounded";

/** What the code looks like, on a page and in a file. */
interface QrLook {
  /**
   * How much of the code may be dirty or covered and still be read: about 7, 15, 25 or 30%. A higher
   * one has more squares. Default `"M"`.
   */
  level?: QrLevel | undefined;
  /** The empty edge that readers need, in squares. Default `4`, as the standard asks for. */
  quietZone?: number | undefined;
  /** `rounded` joins squares that touch into soft lines. Default `"square"`. */
  shape?: Shape | undefined;
  /** The three large marks in the corners. Default `"square"`. */
  eyes?: Eyes | undefined;
}

export interface QrCodeOwnProps extends QrLook {
  /** What a phone reads: an address, or any other text. */
  value: string;
  /** What it is for, for people who can't see it, such as "Link to the menu". */
  label: string;
  /**
   * The width of the plate, in px, which grow with the text, or `"100%"` for all there is. Default `160`.
   */
  size?: number | "100%" | undefined;
  /**
   * A mark in the middle, such as an `<svg>` or an `<img>`. The code then has the level H, and no
   * squares behind the mark. It is decoration: `label` says what the code is for.
   */
  logo?: ReactNode | undefined;
  /**
   * The mark's share of the code's width. It becomes less where the code couldn't be read any more, and
   * is never above 0.3. Default `0.2`.
   */
  logoSize?: number | undefined;
  /** `primary` is the theme's colour, as dark as a reader needs it. Default `"ink"`, which is black. */
  tone?: "ink" | "primary" | undefined;
  /** The plate: white, or the theme's card colour. It is light in dark mode too. Default `"white"`. */
  surface?: "white" | "card" | undefined;
  /**
   * `loading` while the value is on its way, `expired` when it doesn't work any more. Neither draws
   * the value. Default `"ready"`.
   */
  state?: "ready" | "loading" | "expired" | undefined;
  /** Shows a button over an expired code. While a promise that it returns is pending, that is busy. */
  onRefresh?: (() => unknown) | undefined;
  /** Shows the value below a code that is ready, to be typed by hand or copied. Default `false`. */
  showValue?: boolean | undefined;
  /** Default `"Loading"`. */
  loadingLabel?: string | undefined;
  /** What stands over an expired code. Default `"Code expired"`. */
  expiredLabel?: string | undefined;
  /** The button over an expired code. Default `"New code"`. */
  refreshLabel?: string | undefined;
  /** What stands there when the value is empty or too long. Default: a sentence that names the limit. */
  errorLabel?: string | undefined;
}

export type QrCodeProps = QrCodeOwnProps & Omit<PartProps<"div">, "children">;

export interface DownloadQrCodeOptions extends QrLook {
  /** Default `"png"`. */
  type?: "png" | "svg" | undefined;
  /** The file's name, without its ending. Default `"qr-code"`. */
  name?: string | undefined;
  /** The width with the empty edge, in px. An SVG can be printed at any size. Default `1024`. */
  size?: number | undefined;
  /** A dark colour for the squares, in any form that CSS knows. The ground is white. Default `"#000"`. */
  color?: string | undefined;
}

// ---- The drawing. One unit is one square, and 0 is where the empty edge ends.

/** How wide a corner mark is. */
const EYE = 7;
/** Wide enough for a cheap camera, and narrow enough to be seen as a dot. */
const DOT = 0.9;

type IsDark = (x: number, y: number) => boolean;

/** A number in as few signs as a path can have it. */
const short = (value: number) => `${Math.round(value * 100) / 100}`;

/** A square with round corners, drawn clockwise, or the other way to cut it out of one around it. */
function box(x: number, y: number, width: number, radius: number, cut = false): string {
  const side = width - 2 * radius;
  const [r, turn] = [short(radius), cut ? 0 : 1];
  const arc = (dx: number, dy: number) =>
    radius ? `a${r} ${r} 0 0 ${turn} ${short(dx * radius)} ${short(dy * radius)}` : "";
  return cut
    ? `M${short(x + radius)} ${y}${arc(-1, 1)}v${side}${arc(1, 1)}h${side}${arc(1, -1)}v${-side}${arc(-1, -1)}z`
    : `M${short(x + radius)} ${y}h${side}${arc(1, 1)}v${side}${arc(-1, 1)}h${-side}${arc(-1, -1)}v${-side}${arc(1, -1)}z`;
}

function eyesPath(size: number, eyes: Eyes): string {
  // No rounder: at a small size the light corners within the ring would fill up.
  const [outer, inner, middle] = eyes === "rounded" ? [2, 1, 0.8] : [0, 0, 0];
  return [
    [0, 0],
    [size - EYE, 0],
    [0, size - EYE],
  ]
    .map(
      ([x = 0, y = 0]) =>
        box(x, y, 7, outer) + box(x + 1, y + 1, 5, inner, true) + box(x + 2, y + 2, 3, middle),
    )
    .join("");
}

/** Right, down, left, up: the ways along the edges of a square. */
const ways = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const;

/**
 * The outline of all dark squares that touch along a side, with the dark always on the right hand, so
 * that holes turn the other way. One line around them leaves no seams between them.
 */
function outline(isDark: IsDark, size: number, radius: number): string {
  /** Whether an edge leaves this corner that way: dark on its right, light on its left. */
  const hasEdge = (x: number, y: number, way: number) => {
    const right = [
      [x, y],
      [x - 1, y],
      [x - 1, y - 1],
      [x, y - 1],
    ] as const;
    const [dark, light] = [right[way], right[(way + 3) % 4]] as [
      readonly [number, number],
      readonly [number, number],
    ];
    return isDark(...dark) && !isDark(...light);
  };
  const drawn = new Set<number>();
  const key = (x: number, y: number, way: number) => (y * (size + 1) + x) * 4 + way;
  let path = "";
  for (let top = 0; top < size; top += 1) {
    for (let left = 0; left < size; left += 1) {
      // Every outline has an edge to the right somewhere.
      if (!hasEdge(left, top, 0) || drawn.has(key(left, top, 0))) continue;
      let [x, y, way] = [left, top, 0];
      const corners: { x: number; y: number; from: number; to: number }[] = [];
      do {
        drawn.add(key(x, y, way));
        x += ways[way]?.[0] ?? 0;
        y += ways[way]?.[1] ?? 0;
        // To the right first: squares that only touch at a corner stay apart.
        const next = [1, 0, 3].map((turn) => (way + turn) % 4).find((to) => hasEdge(x, y, to)) ?? 0;
        if (next !== way) corners.push({ x, y, from: way, to: next });
        way = next;
      } while (x !== left || y !== top || way !== 0);

      corners.forEach((corner, at) => {
        const [fromX, fromY] = ways[corner.from] as readonly [number, number];
        const [toX, toY] = ways[corner.to] as readonly [number, number];
        const startX = short(corner.x - fromX * radius);
        const startY = short(corner.y - fromY * radius);
        if (at === 0) path += `M${startX} ${startY}`;
        else path += fromX ? `H${startX}` : `V${startY}`;
        if (!radius) return;
        const sweep = (corner.from + 1) % 4 === corner.to ? 1 : 0;
        path += `a${radius} ${radius} 0 0 ${sweep} ${short((fromX + toX) * radius)} ${short((fromY + toY) * radius)}`;
      });
      path += "z";
    }
  }
  return path;
}

interface Drawing {
  /** How many squares it is wide. */
  size: number;
  /** For `fill`. */
  shapes: string;
  /** For `stroke`: lines too short to see, whose round ends are the dots. */
  dots: string;
}

function drawQr({ size, get }: QrMatrix, shape: Shape, eyes: Eyes, hole: number): Drawing {
  const from = (size - hole) / 2;
  const isDark: IsDark = (x, y) => {
    const inEye = (x < EYE && (y < EYE || y >= size - EYE)) || (x >= size - EYE && y < EYE);
    const inHole = x >= from && x < from + hole && y >= from && y < from + hole;
    return !inEye && !inHole && get(x, y);
  };
  const corners = eyesPath(size, eyes);
  if (shape !== "dots") {
    const shapes = corners + outline(isDark, size, shape === "rounded" ? 0.5 : 0);
    return { size, shapes, dots: "" };
  }
  let dots = "";
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      // Not quite nothing: a canvas leaves out a line without a length.
      if (isDark(x, y)) dots += `M${x + 0.5} ${y + 0.5}h.01`;
    }
  }
  return { size, shapes: corners, dots };
}

/** Edges that lie on whole squares are sharp without smoothing. Round ones need it. */
const renderingOf = (shape: Shape, eyes: Eyes) =>
  shape === "square" && eyes === "square" ? "crispEdges" : undefined;

/**
 * How many squares wide the hole for a logo is: the share that was asked for, or less. The level H
 * corrects about 30% of a code's bytes, which lie in blocks of two by four squares. No more than two
 * thirds of that go behind the logo, so that some is left for dirt and light.
 */
function holeOf(size: number, share: number): number {
  const bytes = (size * size - 225) / 8;
  // One more than the logo, to stand free. Odd like the code, so that it is in the middle.
  let width = 2 * Math.round((size * Math.min(Math.max(share, 0), 0.3)) / 2) + 1;
  while (width > 1 && (width / 2 + 1) * (width / 4 + 1) > bytes * 0.2) width -= 2;
  return Math.min(width, 2 * Math.floor((size * 0.3 - 1) / 2) + 1);
}

const edgeOf = (quietZone: number) => Math.max(0, quietZone || 0);

// ---- The component.

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();
function warn(message: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  if (warned.has(message)) return;
  warned.add(message);
  console.warn(`Glowyx UI: ${message}`);
}

const tones = {
  ink: "",
  // At this lightness every hue has 7:1 on white. A browser that can't work it out stays with black.
  primary:
    "supports-[color:oklch(from_red_l_c_h)]:text-[oklch(from_var(--primary)_min(l,0.4)_c_h)]",
};
const surfaces = { white: "bg-white", card: "bg-card" };

/** What stands under an old code's blur, so that no reader gets the old value out of it. */
const OLD = "expired";

/** The code, or why there is none. */
function encode(value: string, ready: boolean, level: QrLevel, minVersion: number) {
  /** The size that a link mostly gets. */
  let version = 3;
  try {
    const matrix = encodeQr(value, { level, minVersion });
    if (ready) return matrix;
    // As large as the real one, so that nothing jumps when that comes.
    version = matrix.version;
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    if (ready) return error.message;
  }
  return encodeQr(OLD, { level, minVersion: version });
}

/**
 * A QR code for a link, a ticket or a login. It is always dark on a light plate, also in dark mode,
 * since many readers fail on the opposite. A server can draw it, and a plain one needs no script. Put
 * the same link beside it: whoever reads the page on a phone can't scan it.
 */
export const QrCode = forwardRef<HTMLElement, QrCodeProps>(function QrCode(
  {
    value,
    label,
    size = 160,
    level = "M",
    quietZone = 4,
    shape = "square",
    eyes = "square",
    logo,
    logoSize = 0.2,
    tone = "ink",
    surface = "white",
    state = "ready",
    onRefresh,
    showValue = false,
    loadingLabel,
    expiredLabel = "Code expired",
    refreshLabel = "New code",
    errorLabel,
    style,
    ...props
  },
  ref,
) {
  const hasLogo = logo !== undefined && logo !== null && logo !== false;
  // The smallest code has no room for a logo.
  const ready = state === "ready";
  const code = encode(value, ready, hasLogo ? "H" : level, hasLogo ? 2 : 1);
  const matrix = typeof code === "string" ? undefined : code;
  const expired = state === "expired";

  const edge = edgeOf(quietZone);
  const width = matrix ? matrix.size + 2 * edge : 0;
  if (ready && matrix && typeof size === "number" && size / width < 2) {
    warn(
      `a QrCode of ${size}px has ${width} squares side by side, with its empty edge, so each is under 2px wide and many cameras can't read it. Give it a size of ${width * 2} or more, or a shorter value.`,
    );
  }
  const hole = matrix && hasLogo ? holeOf(matrix.size, logoSize) : 0;
  const drawing = matrix && drawQr(matrix, shape, eyes, hole);

  return usePart(
    "div",
    "qr-code",
    "inline-flex max-w-full flex-col items-center gap-3 align-top",
    {
      ...props,
      // It grows with the text, so that the words over an expired code have room.
      style: { width: typeof size === "number" ? `${size / 16}rem` : size, ...style },
      children: (
        <>
          <div
            data-slot="qr-code-frame"
            className="w-full rounded-(--glowyx-qr-code-radius,--theme(--radius-xl)) shadow-[0_0_2rem_color-mix(in_oklab,var(--primary)_calc(var(--glow-dark,0)*35%),transparent)]"
          >
            {/* `light` gives all that stands on the plate the colours of the light mode. Without
                overflow-hidden the plate grows higher than a square when its words need that. */}
            <div
              data-slot="qr-code-plate"
              aria-busy={state === "loading" || undefined}
              className={`light relative grid aspect-square w-full grid-cols-[minmax(0,1fr)] place-items-center rounded-(--glowyx-qr-code-radius,--theme(--radius-xl)) text-black [print-color-adjust:exact] forced-color-adjust-none *:[grid-area:1/1] ${surfaces[surface]}`}
            >
              {drawing ? (
                <svg
                  data-slot="qr-code-image"
                  role="img"
                  aria-label={label}
                  viewBox={`${-edge} ${-edge} ${width} ${width}`}
                  shapeRendering={renderingOf(shape, eyes)}
                  // A new code takes the focus of the button that asked for it.
                  tabIndex={onRefresh ? -1 : undefined}
                  className={`block aspect-square w-full rounded-(--glowyx-qr-code-radius,--theme(--radius-xl)) focus-visible:outline-hidden focus-visible:inset-ring-3 focus-visible:inset-ring-ring ${tones[tone]}`}
                >
                  <g
                    fill="currentColor"
                    data-slot="qr-code-squares"
                    className={ready ? "" : expired ? "opacity-20 blur-[1px]" : "opacity-15"}
                  >
                    <path d={state === "loading" ? eyesPath(drawing.size, eyes) : drawing.shapes} />
                    {drawing.dots && state !== "loading" && (
                      <path
                        d={drawing.dots}
                        stroke="currentColor"
                        strokeWidth={DOT}
                        strokeLinecap="round"
                      />
                    )}
                  </g>
                </svg>
              ) : (
                <p
                  data-slot="qr-code-error"
                  className="w-full self-center wrap-anywhere p-3 text-center text-xs"
                >
                  {errorLabel ?? (code as string)}
                </p>
              )}
              {hasLogo && ready && drawing && (
                <span
                  data-slot="qr-code-logo"
                  aria-hidden="true"
                  className="grid aspect-square place-items-center overflow-hidden rounded-[22%] [&>img]:size-full [&>img]:object-contain [&>svg]:size-full"
                  // Half a square stays free on each side.
                  style={{ width: `${((hole - 1) / width) * 100}%` }}
                >
                  {logo}
                </span>
              )}
              {state === "loading" && <Spinner label={loadingLabel} className="size-6" />}
              {(expired || onRefresh) && (
                <div
                  data-slot="qr-code-cover"
                  className="@container grid w-full grid-cols-[minmax(0,1fr)] justify-items-center gap-2 p-2 text-center"
                >
                  {expired && (
                    <p
                      data-slot="qr-code-expired"
                      className="max-w-full wrap-anywhere font-medium text-sm"
                    >
                      {expiredLabel}
                    </p>
                  )}
                  {onRefresh && (
                    <QrCodeRefresh
                      expired={expired}
                      onRefresh={onRefresh}
                      expiredLabel={expiredLabel}
                      refreshLabel={refreshLabel}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
          {showValue && ready && (
            <span
              data-slot="qr-code-value"
              dir="ltr"
              className="max-w-full select-all wrap-anywhere text-center font-mono text-muted-foreground text-xs"
            >
              {value}
            </span>
          )}
        </>
      ),
    },
    ref,
  );
});

/**
 * Saves a QR code as a file. Call it when somebody presses a button. A logo isn't in the file: it may be
 * anything that React draws.
 */
export async function downloadQrCode(
  value: string,
  {
    type = "png",
    name = "qr-code",
    size = 1024,
    color = "#000",
    level,
    quietZone = 4,
    shape = "square",
    eyes = "square",
  }: DownloadQrCodeOptions = {},
): Promise<void> {
  const drawing = drawQr(encodeQr(value, { level }), shape, eyes, 0);
  const edge = edgeOf(quietZone);
  const width = drawing.size + 2 * edge;
  const { shapes, dots } = drawing;

  if (type === "svg") {
    const ink = color.replace(/[&"<]/g, (sign) => `&#${sign.charCodeAt(0)};`);
    const rendering = renderingOf(shape, eyes);
    downloadFile(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${-edge} ${-edge} ${width} ${width}"${rendering ? ` shape-rendering="${rendering}"` : ""}>` +
        `<path fill="#fff" d="M${-edge} ${-edge}h${width}v${width}h${-width}z"/><path fill="${ink}" d="${shapes}"/>` +
        `${dots && `<path stroke="${ink}" stroke-width="${DOT}" stroke-linecap="round" d="${dots}"/>`}</svg>`,
      `${name}.svg`,
    );
    return;
  }

  // Whole pixels for each square, or some would come out wider than others. What is left over goes to
  // the empty edge.
  const scale = Math.max(1, Math.floor(size / width));
  const side = Math.max(Math.round(size), Math.ceil(width));
  const canvas = document.createElement("canvas");
  canvas.width = side;
  canvas.height = side;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Glowyx UI: this browser can't draw the QR code.");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, side, side);
  const start = Math.round((side - scale * drawing.size) / 2);
  context.setTransform(scale, 0, 0, scale, start, start);
  // It keeps black when it doesn't know the colour.
  context.fillStyle = "#000";
  context.fillStyle = color;
  context.fill(new Path2D(shapes));
  context.strokeStyle = context.fillStyle;
  context.lineWidth = DOT;
  context.lineCap = "round";
  if (dots) context.stroke(new Path2D(dots));
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Glowyx UI: this browser can't write a PNG of this size.");
  downloadFile(blob, `${name}.png`);
}

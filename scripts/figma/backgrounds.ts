/** What one picture of a background draws in its box: a gradient all over it, a part of it, or a pattern. */
import type {
  GradientPaint,
  Hold,
  KitNode,
  KitPaint,
  KitStroke,
  SolidPaint,
} from "../../apps/figma/src/kit.ts";
import { cropped } from "./clips.ts";
import { sameColour } from "./colours.ts";
import { type CssGradient, gradientOf, type Spot, spotOf } from "./gradients.ts";
import { lengthOf, wordsOf } from "./lengths.ts";
import type { Rect } from "./page/read.ts";
import { chequersOf, dotsOf, stripesOf, tilesOf, wedgesOf } from "./patterns.ts";
import { boundsOf, moved, pathData } from "./shapes.ts";

/** Something that a background shows. */
export interface Patch {
  /** The part of the box it is in, from the box's corner. Without it, all of it. */
  part?: Rect;
  fill?: KitPaint;
  /** The shapes that have the fill or the line, from the corner of the part. Without it, all of the part. */
  data?: string;
  /** Set when a shape inside another is a hole in it. */
  rule?: "EVENODD";
  stroke?: KitStroke;
}

/** What a sheet says of a picture of a background, beside the picture. */
export interface Laid {
  size: string;
  place: string;
  repeat: string;
}

/** The place of a picture in the room where it is laid out. */
function tileOf({ size, place, repeat }: Laid, [x, y, width, height]: Rect): Rect | undefined {
  const [across = "auto", down = "auto"] = wordsOf(size);
  const [byRow = "", byColumn = byRow] = wordsOf(repeat);
  // A gradient has no size of its own, so these words all mean the whole room.
  const [wide, high] = (
    [
      [across, width, byRow],
      [down, height, byColumn],
    ] as const
  ).map(([word, whole, way]) => {
    const long = /^(?:auto|cover|contain)$/.test(word) ? whole : lengthOf(word, whole);
    return way === "round" && long ? whole / Math.max(1, Math.round(whole / long)) : long;
  });
  if (wide === undefined || high === undefined) return undefined;
  const spot = spotOf(place || "0% 0%", [width - wide, height - high]);
  return spot && [x + spot[0], y + spot[1], wide, high];
}

/** What of a rectangle lies in another one. */
export function shared(a: Rect, b: Rect): Rect {
  const [left, top] = [Math.max(a[0], b[0]), Math.max(a[1], b[1])];
  const [right, bottom] = [Math.min(a[0] + a[2], b[0] + b[2]), Math.min(a[1] + a[3], b[1] + b[3])];
  return [left, top, Math.max(0, right - left), Math.max(0, bottom - top)];
}

type Seen = SolidPaint | undefined;
const alike = (a: SolidPaint, b: SolidPaint) =>
  a.variable === b.variable && sameColour(a.color, b.color);

/**
 * A gradient in these colours. Where one can't be seen it has the colour beside it, all gone: CSS goes
 * from red to nothing through a paler red, and Figma would go through a dirty one.
 */
function paintOf(
  { kind, at, transform }: CssGradient,
  colours: readonly Seen[],
  gone: (paint: SolidPaint) => SolidPaint,
): KitPaint {
  const [first] = colours;
  if (first && colours.every((one) => one && alike(one, first))) return first;
  const stop = (
    place: number,
    { color, variable }: SolidPaint,
  ): GradientPaint["stops"][number] => ({
    at: Math.round(place * 1e4) / 1e4,
    color,
    ...(variable && { variable }),
  });
  return {
    kind,
    transform,
    stops: at.flatMap((place, index) => {
      const own = colours[index];
      if (own) return [stop(place, own)];
      const beside = [colours[index - 1], colours[index + 1]].flatMap((one) => (one ? [one] : []));
      const [one, other] = beside;
      if (!one) return [stop(place, { kind: "solid", color: [0, 0, 0, 0] })];
      return other && !alike(one, other)
        ? [stop(place, gone(one)), stop(place, gone(other))]
        : [stop(place, gone(one))];
    }),
  };
}

/**
 * What a picture of a background shows in a box of this size, the lowest first. `colours` are those of its
 * gradient, and `gone` makes one see-through. Undefined for what neither a gradient nor a pattern can be.
 */
export function patchesOf(
  css: string,
  laid: Laid,
  { inside, size }: { inside: Rect; size: Spot },
  colours: readonly Seen[],
  gone: (paint: SolidPaint) => SolidPaint,
): Patch[] | undefined {
  const tile = tileOf(laid, inside);
  if (!tile) return undefined;
  if (colours.length > 0 && !colours.some(Boolean)) return [];
  const [x, y, width, height] = tile;
  const gradient = gradientOf(css, width, height);
  const seen = shared(tile, inside);
  const [across, down] = [2, 3].map((side) => (seen[side] ?? 0) > (inside[side] ?? 0) - 0.5);
  const [byRow = "repeat", byColumn = byRow] = wordsOf(laid.repeat);
  const isOne =
    (across || /no-repeat|repeat-y/.test(byRow)) && (down || /no-repeat|repeat-x/.test(byColumn));

  if (gradient && !gradient.repeats && isOne) {
    const paint = paintOf(gradient, colours, gone);
    const whole: Rect = [-x, -y, size[0], size[1]];
    if (across && down) return [{ fill: cropped(paint, whole, tile) }];
    if (seen[2] <= 0 || seen[3] <= 0) return [];
    const part: Rect = [seen[0] - x, seen[1] - y, seen[2], seen[3]];
    return [{ part: seen, fill: cropped(paint, part, tile) }];
  }
  const isRound = gradient?.kind === "angular";
  if (gradient?.repeats && !isRound) {
    if (!isOne) return undefined;
    return stripesOf(gradient, [width, height])?.flatMap(({ colour, data }) => {
      const fill = colours[colour];
      return fill && data ? [{ part: tile, fill, data }] : [];
    });
  }
  const from: Rect = [x - inside[0], y - inside[1], width, height];
  const room: Spot = [inside[2], inside[3]];
  if (gradient && /^(?:(?:repeat|round)\b ?)+$/.test(laid.repeat)) {
    const shapes = tilesOf(gradient, from, room) ?? wedgesOf(gradient, from, room);
    if (shapes || gradient.kind === "linear")
      return shapes?.flatMap(({ colour, data }) => {
        const fill = colours[colour];
        return fill && data ? [{ part: inside, fill, data }] : [];
      });
  }
  const lines = gradient && !isRound ? dotsOf(gradient, from, room) : chequersOf(css, from, room);
  const paint = lines && colours[lines.colour];
  if (!lines || !paint) return undefined;
  const ground = lines.around.flatMap((index) => colours[index] ?? [])[0];
  const { data, weight, dash, cap } = lines;
  return [
    ...(ground ? [{ part: inside, fill: ground }] : []),
    { part: inside, data, stroke: { paint, weight, align: "CENTER", dash, cap } },
  ];
}

const round = (x: number) => Math.round(x * 100) / 100 + 0;

/** The layers that show patches in a box of this size, from the point `from` in it. */
export function layersOf(
  patches: readonly Patch[],
  { inside, size: [width, height] }: { inside: Rect; size: Spot },
  [dx, dy]: Spot = [0, 0],
): KitNode[] {
  const place = ([x, y, width, height]: Rect, hold: readonly [Hold, Hold]) => ({
    ...{ x: round(x - dx), y: round(y - dy), width: round(width), height: round(height) },
    ...{ across: "FIXED" as const, down: "FIXED" as const, loose: true as const, hold },
  });
  return patches.flatMap(({ part, fill, data, rule, stroke }): KitNode[] => {
    const seen = part ? shared(part, inside) : inside;
    const fills = fill && {
      fills: [part || !fill ? fill : cropped(fill, inside, [0, 0, width, height])],
    };
    if (data === undefined) {
      const hold = part ? (["SCALE", "SCALE"] as const) : (["STRETCH", "STRETCH"] as const);
      return seen[2] < 0.05 || seen[3] < 0.05
        ? []
        : [{ kind: "rect", name: "background", ...place(seen, hold), ...fills }];
    }
    const [x = 0, y = 0] = part ?? [];
    const subpaths = moved(data, [1, 0, 0, 1, x, y]);
    const at = boundsOf(subpaths);
    const box: Rect = [at.left, at.top, at.right - at.left, at.bottom - at.top];
    const path = pathData(subpaths, -at.left, -at.top);
    return [
      {
        ...{ kind: "vector", name: "pattern", ...place(box, ["SCALE", "SCALE"]), ...fills },
        paths: [{ data: path, rule: fill ? (rule ?? "NONZERO") : "NONE" }],
        ...(stroke && { stroke }),
      },
    ];
  });
}

import { spreadLabels } from "./chart-layout.js";
import { type Point, round } from "./chart-utils.js";

// How high the layers of a pyramid are, and where their names stand. All lengths are pixels of a page with 16px text: the
// chart writes them in rem, so that a server can place the names already, and they keep to their layers when text grows.

/** The least height of a layer: one of zero is still a line. */
const LINE = 2;
/** The least width of such a line at the tip, where the pyramid itself has none. */
const LEAST_WIDTH = 12;

export interface LayerSpan {
  top: number;
  bottom: number;
}

/**
 * Where each layer begins and ends, from the tip down. With `sizes`, the area of each is its share of all, without the
 * gaps between them. Heights alone would lie: a wide layer looks many times larger than a narrow one of the same height.
 */
export function layerSpans(
  count: number,
  { height, gap, sizes }: { height: number; gap: number; sizes?: readonly number[] | undefined },
): LayerSpan[] {
  // Gaps never take more than a third.
  const space = count > 1 ? Math.min(gap, height / 3 / (count - 1)) : 0;
  const most = sizes ? Math.max(0, ...sizes) : 0;
  if (!sizes || !(most > 0)) {
    const each = (height - space * (count - 1)) / count;
    return Array.from({ length: count }, (_, i) => {
      const top = i * (each + space);
      return { top, bottom: top + each };
    });
  }
  // A triangle from the tip has an area that grows with the square of its height. So a layer from `top` with the area `a`
  // ends at the root of `top² + a`, by a scale that all layers share. The gaps leave no formula for it: it is searched.
  const spans = (scale: number) => {
    let at = 0;
    return sizes.map((size) => {
      const top = at;
      const bottom = Math.max(top + LINE, Math.sqrt(top * top + (size / most) * scale));
      at = bottom + space;
      return { top, bottom };
    });
  };
  let low = 0;
  let high = height * height;
  for (let i = 0; i < 40; i++) {
    const middle = (low + high) / 2;
    if ((spans(middle).at(-1)?.bottom ?? 0) > height) high = middle;
    else low = middle;
  }
  return spans(low);
}

/** A closed outline with its corners rounded, each by no more than half of its shorter side. */
export function roundedPath(points: readonly Point[], radius: number): string {
  const steps = points.map((point, i) => {
    const toward = (other: Point) => {
      const length = Math.hypot(other.x - point.x, other.y - point.y);
      const part = length > 0 ? Math.min(radius, length / 2) / length : 0;
      return `${round(point.x + (other.x - point.x) * part)} ${round(point.y + (other.y - point.y) * part)}`;
    };
    const before = points.at(i - 1) as Point;
    const after = points[(i + 1) % points.length] as Point;
    return `${toward(before)}Q${round(point.x)} ${round(point.y)} ${toward(after)}`;
  });
  return `M${steps.join("L")}Z`;
}

/** About how wide a text is: rather too much than too little. Chinese, Japanese and Korean signs are square. */
const widthOf = (text: string, font: number) =>
  Array.from(text).reduce((sum, sign) => sum + (sign > "\u2e7f" ? 1 : 0.57), 0) * font;

function linesOf(text: string, font: number, width: number): number {
  let lines = 1;
  let at = 0;
  for (const word of text.split(/\s+/)) {
    const length = widthOf(word, font);
    if (at > 0 && at + length > width) {
      lines += 1;
      at = 0;
    }
    lines += Math.max(0, Math.ceil(length / width) - 1);
    at += length + font * 0.3;
  }
  return lines;
}

/** The pyramid, the text, and how wide a chart is at least when names stand beside it: Tailwind's `@md` and `@xl`. */
const sizes = {
  sm: { width: 192, height: 160, font: 12, line: 16, from: 448 },
  md: { width: 256, height: 216, font: 14, line: 20, from: 448 },
  lg: { width: 352, height: 296, font: 14, line: 20, from: 576 },
} as const;
/** The font of a detail, and its line. */
const DETAIL = { font: 12, line: 16 };
/** Between the pyramid and the names beside it, where lines bend to them. */
const SIDE = 24;
/** Between two names, and around a text on a layer. */
const AIR = 4;
/** How much higher a pyramid may get for the names beside it. */
const STRETCH = 2;

export interface LayerText {
  /** The name with its number, on one line where it fits. */
  title: string;
  detail: string | undefined;
}

export interface PyramidOptions {
  size: keyof typeof sizes;
  /** Whether the tip is below. */
  down: boolean;
  gap: number;
  /** The names on the layers where they fit, or all beside them. */
  inside: boolean;
  /** Whether names are pressed, which takes 24 pixels each. */
  pressed: boolean;
  /** The areas, or none for layers of one height. */
  sizes?: readonly number[] | undefined;
}

export interface PyramidLayer {
  path: string;
  /** Its middle, from the top. */
  y: number;
  /** How wide it is there. */
  width: number;
  /** Whether a number fits on it. */
  roomy: boolean;
  /** Where the number stands: its middle from the top, moved apart from others beside the pyramid. */
  numberY: number;
  /** How far the number is from the pyramid's middle: 0 on the layer, or past the edge of all that it stands beside. */
  numberX: number;
  /** The width of the text on the layer, or null where it stands beside it. */
  inside: number | null;
  /** The middle of the text, from the top. */
  textY: number;
  /** The line from the layer to its text beside it. */
  leader: string;
}

export interface Pyramid {
  width: number;
  height: number;
  /** Where the names beside it begin. */
  side: number;
  layers: readonly PyramidLayer[];
  /** Whether the names find a place at all. Without one they are a list below it at any width. */
  fits: boolean;
}

/** All of a pyramid with a text for each layer, from the top. */
export function pyramidLayout(texts: readonly LayerText[], options: PyramidOptions): Pyramid {
  const { width, height } = sizes[options.size];
  const first = place(texts, height, options);
  if (first.needed <= height) return { ...first.pyramid, width, height, fits: true };
  // More text than the pyramid is high. It grows, which gives the layers more room for it too.
  const taller = Math.min(Math.ceil(first.needed), height * STRETCH);
  const second = place(texts, taller, options);
  if (second.needed <= taller) return { ...second.pyramid, width, height: taller, fits: true };
  return { ...first.pyramid, width, height, fits: false };
}

function place(
  texts: readonly LayerText[],
  height: number,
  { size, down, gap, inside, pressed, sizes: areas }: PyramidOptions,
) {
  const { width, font, line, from } = sizes[size];
  const side = width + SIDE;
  const slope = width / height;
  // The spans go from the tip, and the texts from the top.
  const spans = layerSpans(texts.length, {
    height,
    gap,
    sizes: down && areas ? [...areas].reverse() : areas,
  });
  if (down) spans.reverse();

  const heightOf = ({ title, detail }: LayerText, room: number) =>
    linesOf(title, font, room) * line +
    (detail ? linesOf(detail, DETAIL.font, room) * DETAIL.line : 0);

  const layers = spans.map(({ top, bottom }, i) => {
    const middle = (top + bottom) / 2;
    const text = texts[i] as LayerText;
    const longest = Math.max(
      ...`${text.title} ${text.detail ?? ""}`.split(/\s+/).map((word) => widthOf(word, font)),
    );
    // A text is as wide as the layer is where the text begins on the narrow side, and no word of it is cut.
    let room: number | null = null;
    for (let lines = 1; inside && room === null && lines <= 5; lines++) {
      const tall = lines * line;
      const free = (middle - tall / 2) * slope - 4 * AIR;
      if (tall > bottom - top - AIR || free < longest) break;
      if (heightOf(text, free) <= tall) room = Math.floor(free);
    }
    const [a, b] = [top * slope, bottom * slope].map((w) =>
      bottom - top <= LINE + 1 ? Math.max(LEAST_WIDTH, w) : w,
    ) as [number, number];
    const y = (at: number) => (down ? height - at : at);
    const x = width / 2;
    const corners =
      a > 0
        ? [
            { x: x - a / 2, y: y(top) },
            { x: x + a / 2, y: y(top) },
            { x: x + b / 2, y: y(bottom) },
            { x: x - b / 2, y: y(bottom) },
          ]
        : [
            { x, y: y(top) },
            { x: x + b / 2, y: y(bottom) },
            { x: x - b / 2, y: y(bottom) },
          ];
    return {
      path: roundedPath(corners, Math.min(4, (bottom - top) / 2)),
      y: round(y(middle)),
      width: round((a + b) / 2),
      roomy: bottom - top >= line && middle * slope >= 2 * line,
      inside: room,
    };
  });

  const least = pressed ? 24 : 0;
  const beside = layers.flatMap((layer, i) => (layer.inside === null ? [i] : []));
  const tall = beside.map(
    (i) => Math.max(least, heightOf(texts[i] as LayerText, from - side)) + AIR,
  );
  // The first and the last name may stand out over the pyramid by nothing: half a name is kept at both ends.
  const [head = 0, foot = 0] = [(tall[0] ?? 0) / 2, (tall.at(-1) ?? 0) / 2];
  const at = spreadLabels(
    beside.map((i) => (layers[i] as { y: number }).y - head),
    tall,
    height - head - foot,
  );
  const small = layers.flatMap((layer, i) => (layer.roomy ? [] : [i]));
  const numbers = spreadLabels(
    small.map((i) => (layers[i] as { y: number }).y - line / 2),
    line,
    height - line,
  );

  return {
    needed: tall.reduce((sum, each) => sum + each, 0),
    pyramid: {
      side,
      layers: layers.map((layer, i): PyramidLayer => {
        const k = beside.indexOf(i);
        const textY = k < 0 ? layer.y : round((at[k] as number) + head);
        const s = small.indexOf(i);
        const numberY = s < 0 ? layer.y : round((numbers[s] as number) + line / 2);
        // The pyramid's edge where the number is nearest to its base.
        const edge = Math.min(height, (down ? height - numberY : numberY) + line / 2) * slope;
        return {
          ...layer,
          numberY,
          numberX: s < 0 ? 0 : round(edge / 2),
          textY,
          leader:
            k < 0
              ? ""
              : `M${round(width / 2 + layer.width / 2 + AIR)} ${layer.y}H${width + 6}L${side - AIR} ${textY}`,
        };
      }),
    },
  };
}

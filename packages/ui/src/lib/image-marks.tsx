import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef } from "react";

/** A mark on a picture, as plain data to store. Every number counts in the picture's own pixels. */
export interface ImageMark {
  id: string;
  type: "arrow" | "box" | "pen" | "text" | "number" | "redact";
  /**
   * One corner of its box, and the way to the other: `width` and `height` may be below 0. An arrow
   * goes from the first corner to the other. A text begins at the top and wraps at `width`; with 0 it
   * goes on to the picture's edge. A number stands in the middle of its box.
   */
  x: number;
  y: number;
  width: number;
  height: number;
  /** The way of a pen, or the two ends of an arrow, which then has no use for its box. */
  points?: readonly (readonly [number, number])[] | undefined;
  /** The name of a colour token, such as `"chart-1"`. A black bar is black whatever it says. */
  color: string;
  /** What a text says. For a number, what stands in it: by default they count 1, 2, 3. */
  text?: string | undefined;
}

interface Size {
  width: number;
  height: number;
}

/** The name of a colour token. */
type Paint = { token: string };

/** What both ways of drawing understand. */
type Shape =
  /** Black in every theme. */
  | { kind: "bar"; x: number; y: number; width: number; height: number }
  | { kind: "fill"; d: string; paint: Paint }
  /** With round ends and corners. */
  | { kind: "line"; d: string; paint: Paint; width: number }
  | {
      kind: "text";
      text: string;
      x: number;
      y: number;
      size: number;
      align: "start" | "middle" | "end";
      isRtl: boolean;
      paint: Paint;
      /** The width of the light round the letters. */
      halo: number;
    };

/** The same in both, or a line that fits on the screen would be too long in the file. */
const FONT = "system-ui, sans-serif";
const WEIGHT = 600;
/** From one line of a text to the next, in heights of its letters. */
const LEADING = 1.3;

/** What a mark is drawn on, so that it can be seen on any part of a picture. */
const GROUND: Paint = { token: "background" };

const isRtl = (text: string) =>
  /^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/u.test(
    text,
  );

/** One letter with all that belongs to it: accents, skin tones, the parts of a joined emoji. */
const LETTERS = /\p{RI}{2}|\p{M}+|\P{M}[\p{M}\p{EMod}]*(?:\u200d\P{M}[\p{M}\p{EMod}]*)*/gu;
/** Letters that need no space between two words to begin a new line. */
const WIDE =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303f\uff00-\uff60]/u;

/**
 * About how wide a letter is, in heights: rather more than it is. The server has no font to measure,
 * and it has to break a text where the browser does.
 */
function widthOf(letter: string): number {
  // Linux has the widest of the system's fonts, DejaVu Sans, and these are its letters.
  if (/^[ .,:;'’|iIjl]/.test(letter)) return 0.4;
  if (/^[frt\-"/\\!()[\]]/.test(letter)) return 0.52;
  if (/^[mwMW@%]/.test(letter)) return 1.11;
  if (WIDE.test(letter)) return 1.05;
  if (/^\p{Lu}/u.test(letter)) return 0.86;
  if (/^\p{Extended_Pictographic}|^\p{RI}/u.test(letter)) return 1.4;
  return 0.72;
}

/** The lines of a text that has so much room, counted in heights of its letters. */
function wrap(text: string, room: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.replace(/\t/g, " ").split(/\r\n|\r|\n/)) {
    let line = "";
    let used = 0;
    // Words with the space behind them, and each wide letter by itself.
    for (const word of paragraph.match(/[^ ]+ *| +/g) ?? [""]) {
      const letters = word.match(LETTERS) ?? [];
      const wide = letters.map(widthOf);
      const length = wide.reduce((sum, each, i) => sum + (letters[i]?.trim() ? each : 0), 0);
      const isBreakable = length > room || WIDE.test(word);
      if (!isBreakable && line && used + length > room) {
        lines.push(line);
        line = "";
        used = 0;
      }
      letters.forEach((letter, i) => {
        const width = wide[i] ?? 0;
        if (isBreakable && line && letter.trim() && used + width > room) {
          lines.push(line);
          line = "";
          used = 0;
        }
        line += letter;
        used += width;
      });
    }
    lines.push(line);
  }
  return lines.map((line) => line.trimEnd());
}

const boxOf = ({ x, y, width, height }: Size & { x: number; y: number }) => ({
  x,
  y,
  width,
  height,
});

const round = (value: number) => Number(value.toFixed(2));
const at = (x: number, y: number) => `${round(x)} ${round(y)}`;

const disc = (x: number, y: number, radius: number) => {
  const r = round(radius);
  return `M${at(x - r, y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
};

/** A line through the points, without the corners between them. */
function curve(points: readonly (readonly [number, number])[]): string {
  const [first, ...rest] = points as [[number, number], ...[number, number][]];
  const last = rest.pop();
  // A dot: a line of no length has round ends in every browser only when it is a line.
  if (!last) return `M${at(...first)}l0.01 0`;
  const through = rest.map(([x, y], i) => {
    const [nextX, nextY] = rest[i + 1] ?? last;
    return `Q${at(x, y)} ${at((x + nextX) / 2, (y + nextY) / 2)}`;
  });
  return `M${at(...first)}${through.join("")}L${at(...last)}`;
}

/** Its line on a slightly wider one in the page's colour. */
const cased = (d: string, paint: Paint, width: number): Shape[] => [
  { kind: "line", d, paint: GROUND, width: width * 1.7 },
  { kind: "line", d, paint, width },
];

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const pointsOf = ({ points }: ImageMark) =>
  Array.isArray(points)
    ? (points as readonly (readonly [number, number])[]).filter(
        (point) => Array.isArray(point) && isNumber(point[0]) && isNumber(point[1]),
      )
    : [];

const types = ["arrow", "box", "pen", "text", "number", "redact"];

/** The marks that can be drawn. Stored ones may come from a later version, or be damaged. */
const known = (marks: readonly ImageMark[]) =>
  marks.filter(
    (mark) =>
      types.includes(mark?.type) &&
      typeof (mark.text ?? "") === "string" &&
      ((mark.type === "pen" && pointsOf(mark).length > 0) ||
        (mark.type !== "pen" && [mark.x, mark.y, mark.width, mark.height].every(isNumber))),
  );

/** How thick a line is on a picture of this size: as thick on each when they are shown as large. */
const lineOf = ({ width, height }: Size) => Math.max(1, Math.max(width, height) / 250);

function shapesOf(mark: ImageMark, picture: Size, place: number): Shape[] {
  const line = lineOf(picture);
  const x = Math.min(mark.x, mark.x + mark.width);
  const y = Math.min(mark.y, mark.y + mark.height);
  const width = Math.abs(mark.width);
  const height = Math.abs(mark.height);
  const paint: Paint = { token: String(mark.color) };

  switch (mark.type) {
    case "redact": {
      // Whole pixels, outwards: half a pixel at the edge would let through what is under it.
      const [left, top] = [Math.floor(x), Math.floor(y)];
      const [right, bottom] = [Math.ceil(x + width), Math.ceil(y + height)];
      if (right === left || bottom === top) return [];
      return [{ kind: "bar", x: left, y: top, width: right - left, height: bottom - top }];
    }
    case "box": {
      const r = round(Math.min(line * 1.5, width / 2, height / 2));
      const [w, h] = [round(width - 2 * r), round(height - 2 * r)];
      const d =
        `M${at(x + r, y)}h${w}a${r} ${r} 0 0 1 ${r} ${r}v${h}a${r} ${r} 0 0 1 ${-r} ${r}` +
        `h${-w}a${r} ${r} 0 0 1 ${-r} ${-r}v${-h}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
      return cased(d, paint, line);
    }
    case "pen":
      return cased(curve(pointsOf(mark)), paint, line);
    case "arrow": {
      const points = pointsOf(mark);
      const [fromX, fromY] = points[0] ?? [mark.x, mark.y];
      const [toX, toY] = (points.length > 1 && points.at(-1)) || [
        mark.x + mark.width,
        mark.y + mark.height,
      ];
      const length = Math.hypot(toX - fromX, toY - fromY);
      if (length === 0) return [];
      const [dx, dy] = [(toX - fromX) / length, (toY - fromY) / length];
      // A short arrow has a small head, or it would be nothing else.
      const head = Math.min(line * 5, length * 0.6);
      const side = head * 0.75;
      const [backX, backY] = [toX - dx * head, toY - dy * head];
      const wings = [1, -1].map((way) => at(backX - dy * side * way, backY + dx * side * way));
      return cased(
        `M${at(fromX, fromY)}L${at(toX, toY)}M${wings[0]}L${at(toX, toY)}L${wings[1]}`,
        paint,
        line,
      );
    }
    case "number": {
      const text = mark.text || String(place);
      const [middleX, middleY] = [x + width / 2, y + height / 2];
      const size = line * 6;
      // Long ones make their disc larger instead of standing over its edge.
      const wide = [...text].reduce((sum, letter) => sum + widthOf(letter), 0) * size;
      const radius = Math.max(Math.min(width, height) / 2, line * 5.5, wide / 2 + line * 2);
      const d = disc(middleX, middleY, radius);
      return [
        { kind: "fill", d, paint: GROUND },
        ...cased(d, paint, line),
        {
          kind: "text",
          text,
          x: middleX,
          // The middle of a capital letter is about a third of its height above the line it stands on.
          y: middleY + size * 0.36,
          size,
          align: "middle",
          isRtl: false,
          paint: { token: "foreground" },
          halo: 0,
        },
      ];
    }
    case "text": {
      const size = line * 6.5;
      const room = width || Math.max(size, picture.width - x);
      return wrap(mark.text ?? "", room / size).flatMap((text, i): Shape[] => {
        if (!text) return [];
        const rtl = isRtl(mark.text ?? "");
        return [
          {
            kind: "text",
            text,
            x: rtl ? x + room : x,
            y: y + size * (1 + i * LEADING),
            size,
            align: "start",
            isRtl: rtl,
            paint,
            halo: line * 1.6,
          },
        ];
      });
    }
    default:
      return [];
  }
}

function allShapes(marks: readonly ImageMark[], picture: Size) {
  let count = 0;
  return known(marks).map((mark) => {
    if (mark.type === "number") count++;
    return { id: mark.id, shapes: shapesOf(mark, picture, count) };
  });
}

/** Only a name: a stored `url(…)` would have the page load something from somebody else's site. */
const colorName = (token: string) => (/^[a-z][\w-]*$/i.test(token) ? token : "foreground");

const cssOf = (paint: Paint) => `var(--${colorName(paint.token)}, var(--foreground))`;

const words: Record<ImageMark["type"], [one: string, many: string]> = {
  arrow: ["arrow", "arrows"],
  box: ["box", "boxes"],
  pen: ["drawing", "drawings"],
  number: ["number", "numbers"],
  redact: ["black bar", "black bars"],
  text: ["text", "texts"],
};

/** "2 arrows, box, text: The date is wrong". */
function inWords(marks: readonly ImageMark[]): string {
  const drawings = marks.filter(({ type }) => type !== "text").map(({ type }) => type);
  const counted = [...new Set(drawings)].map((type) => {
    const count = drawings.filter((other) => other === type).length;
    return count > 1 ? `${count} ${words[type][1]}` : words[type][0];
  });
  const said = marks
    .filter(({ type, text }) => type === "text" && text?.trim())
    .map(({ text }) => `text: ${text?.replace(/\s+/g, " ").trim()}`);
  const all = [...counted, ...said].join(", ");
  return all.charAt(0).toUpperCase() + all.slice(1);
}

export interface ImageMarksOwnProps {
  /** What to draw, the first at the bottom. One of a type that this version doesn't know is left out. */
  marks: readonly ImageMark[];
  /** The picture's own size in pixels, in which the marks count. */
  width: number;
  height: number;
  /**
   * What a screen reader says. Default: the marks in English words, such as "Arrow, box, text: The date
   * is wrong". Where a list beside it says the same, pass `aria-hidden` instead.
   */
  label?: string | ((marks: readonly ImageMark[]) => string) | undefined;
}

export type ImageMarksProps = ImageMarksOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children" | "viewBox" | keyof ImageMarksOwnProps>;

/**
 * Lays stored marks over a picture. Put it after the picture in a `relative` parent of the same shape.
 * Over a picture with `object-cover`, pass `preserveAspectRatio="xMidYMid slice"`.
 *
 * A black bar here only covers: whoever has the page has the picture under it. To take something out
 * of a picture, send the file that `paintMarks` has drawn on, and not the picture with its marks.
 */
export const ImageMarks = forwardRef<SVGSVGElement, ImageMarksProps>(function ImageMarks(
  { marks, width, height, label = inWords, className, style, ...props },
  ref,
) {
  const drawn = known(marks);
  const name = typeof label === "function" ? label(drawn) : label;
  const isHidden =
    props["aria-hidden"] === true || props["aria-hidden"] === "true" || drawn.length === 0;
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: it is an image with a name, or hidden.
    <svg
      ref={ref}
      data-slot="image-marks"
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${width} ${height}`}
      {...(isHidden ? { "aria-hidden": true } : { role: "img", "aria-label": name || undefined })}
      {...props}
      // The colours are part of the picture, in forced colours too.
      className={cn(
        "pointer-events-none absolute inset-0 size-full forced-color-adjust-none",
        className,
      )}
      // What the text around it has would move the letters, and the file has none of it.
      style={{
        letterSpacing: "normal",
        wordSpacing: "normal",
        fontStyle: "normal",
        textTransform: "none",
        ...style,
      }}
    >
      {allShapes(marks, { width, height }).map(({ id, shapes }, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: stored ids may be there twice
        <g key={`${id} ${i}`} data-mark={id}>
          {shapes.map((shape, at) =>
            shape.kind === "bar" ? (
              // biome-ignore lint/suspicious/noArrayIndexKey: the shapes of a mark have no other name
              <rect key={at} {...boxOf(shape)} fill="#000" />
            ) : shape.kind === "text" ? (
              <text
                // biome-ignore lint/suspicious/noArrayIndexKey: the shapes of a mark have no other name
                key={at}
                x={round(shape.x)}
                y={round(shape.y)}
                direction={shape.isRtl ? "rtl" : "ltr"}
                textAnchor={shape.align}
                fontFamily={FONT}
                fontWeight={WEIGHT}
                fontSize={round(shape.size)}
                style={{ fill: cssOf(shape.paint), stroke: shape.halo ? cssOf(GROUND) : "none" }}
                strokeWidth={round(shape.halo)}
                strokeLinejoin="round"
                paintOrder="stroke"
              >
                {shape.text}
              </text>
            ) : (
              <path
                // biome-ignore lint/suspicious/noArrayIndexKey: the shapes of a mark have no other name
                key={at}
                d={shape.d}
                strokeLinecap="round"
                strokeLinejoin="round"
                {...(shape.kind === "fill"
                  ? { style: { fill: cssOf(shape.paint) } }
                  : {
                      style: { fill: "none", stroke: cssOf(shape.paint) },
                      strokeWidth: round(shape.width),
                    })}
              />
            ),
          )}
        </g>
      ))}
    </svg>
  );
});

/**
 * The colours of the marks as they look where `element` stands, for `paintMarks`. A file has no
 * theme, so somebody has to say what `"chart-1"` is in it.
 */
export function markColors(element: Element, marks: readonly ImageMark[]): Record<string, string> {
  const style = getComputedStyle(element);
  const names = ["background", "foreground", ...known(marks).map((mark) => String(mark.color))];
  return Object.fromEntries(
    names.flatMap((name) => {
      const value = style.getPropertyValue(`--${colorName(name)}`).trim();
      return value ? [[name, value]] : [];
    }),
  );
}

/** Fills every pixel of the canvas that the bar touches, however the canvas is scaled. */
function paintBar(
  context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  { x, y, width, height }: Size & { x: number; y: number },
): void {
  const { a, b, c, d, e, f } = context.getTransform();
  context.fillStyle = "#000";
  if (b !== 0 || c !== 0) {
    // Turned: its edges run through the pixels, so it goes a little further.
    const more = 1 / Math.min(Math.hypot(a, b), Math.hypot(c, d));
    context.fillRect(x - more, y - more, width + 2 * more, height + 2 * more);
    return;
  }
  const [left, right] = [a * x + e, a * (x + width) + e].sort((one, other) => one - other);
  const [top, bottom] = [d * y + f, d * (y + height) + f].sort((one, other) => one - other);
  const [startX, startY] = [Math.floor(left as number), Math.floor(top as number)];
  context.save();
  context.resetTransform();
  context.fillRect(
    startX,
    startY,
    Math.ceil(right as number) - startX,
    Math.ceil(bottom as number) - startY,
  );
  context.restore();
}

/**
 * Draws marks into a canvas that has the picture on it, as `ImageMarks` shows them. `colors` says what
 * each token's name is in the file; `background`, the edge round every mark, is white without one and
 * `foreground` black. A mark whose colour isn't in it is drawn in the foreground's.
 *
 * `picture` is the size that the marks count in, for a canvas that is scaled. Default: the canvas's own.
 * After this, what is under a black bar is gone from the canvas.
 */
export function paintMarks(
  context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  marks: readonly ImageMark[],
  colors: Readonly<Record<string, string>> = {},
  picture: { width: number; height: number } = context.canvas,
): void {
  const foreground = colors.foreground || "#000";
  const colorOf = (paint: Paint) => {
    const own = Object.hasOwn(colors, paint.token) ? colors[paint.token] : undefined;
    return own || (paint.token === "background" ? "#fff" : foreground);
  };
  /** A canvas ignores a colour it doesn't know, and would go on with the last one. */
  const dip = (style: "fillStyle" | "strokeStyle", paint: Paint) => {
    context[style] = "#000";
    context[style] = colorOf(paint);
  };

  context.save();
  // Whatever the caller drew with before: a bar that lets something through hides nothing.
  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-over";
  context.shadowColor = "transparent";
  if (context.filter !== undefined) context.filter = "none";
  // A canvas in the page has the spaces of the text around it.
  if ("letterSpacing" in context) {
    context.letterSpacing = "0px";
    context.wordSpacing = "0px";
  }
  context.setLineDash([]);
  context.lineCap = "round";
  context.lineJoin = "round";
  context.textBaseline = "alphabetic";
  for (const { shapes } of allShapes(marks, picture)) {
    for (const shape of shapes) {
      if (shape.kind === "text") {
        context.font = `${WEIGHT} ${round(shape.size)}px ${FONT}`;
        context.direction = shape.isRtl ? "rtl" : "ltr";
        context.textAlign = shape.align === "middle" ? "center" : shape.align;
        if (shape.halo) {
          dip("strokeStyle", GROUND);
          context.lineWidth = round(shape.halo);
          context.strokeText(shape.text, round(shape.x), round(shape.y));
        }
        dip("fillStyle", shape.paint);
        context.fillText(shape.text, round(shape.x), round(shape.y));
      } else if (shape.kind === "bar") {
        paintBar(context, shape);
      } else if (shape.kind === "line") {
        dip("strokeStyle", shape.paint);
        context.lineWidth = round(shape.width);
        context.stroke(new Path2D(shape.d));
      } else {
        dip("fillStyle", shape.paint);
        context.fill(new Path2D(shape.d));
      }
    }
  }
  context.restore();
}

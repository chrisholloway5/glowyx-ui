import type { VennCircle } from "./venn-circles.js";
import type { VennMask } from "./venn-sets.js";

/** All in pixels, from the plot's top left corner. */
export interface VennPlot {
  circles: VennCircle[];
  names: VennPlace[];
  /** In the order of `parts`. */
  parts: VennPartPlace[];
}

/** The middle of a text, and the line that leads from it to what it means, where it doesn't lie there itself. */
export interface VennPlace {
  x: number;
  y: number;
  /** The most it may take. */
  width: number;
  line: { x: number; y: number; toX: number; toY: number } | null;
}

export interface VennPartPlace {
  /** The middle of the part, where most of it is around. */
  at: { x: number; y: number };
  /** Where a text stands, and which of them, or null when none has any room. */
  text: (VennPlace & { choice: number }) | null;
}

export interface VennText {
  width: number;
  height: number;
}

export interface VennPlotOptions {
  /** In any unit. */
  circles: readonly VennCircle[];
  /** The width of each set's name. */
  names: readonly number[];
  /** The texts that would do for a part, the best one first. The last one may stand outside, at the end of a line. */
  parts: readonly { mask: VennMask; texts: readonly VennText[] }[];
  width: number;
  height: number;
  /** The height of a line of text. */
  line: number;
}

const GAP = 4;

/** The shape of the box that holds these circles and their names. Two that stand apart want a wide one. */
export function vennAspect(circles: readonly VennCircle[]): number {
  const { width, height } = boundsOf(circles);
  return Math.min(1.9, Math.max(1, width / Math.max(1e-9, height * 1.18)));
}

function boundsOf(circles: readonly VennCircle[]) {
  const drawn = circles.filter(({ r }) => r > 0);
  const left = Math.min(...drawn.map(({ x, r }) => x - r));
  const top = Math.min(...drawn.map(({ y, r }) => y - r));
  return {
    left,
    top,
    width: Math.max(...drawn.map(({ x, r }) => x + r)) - left,
    height: Math.max(...drawn.map(({ y, r }) => y + r)) - top,
  };
}

/** How far a text around a point stays from every edge of its part. Below 0 it sticks out. */
function roomAt(
  circles: readonly VennCircle[],
  mask: VennMask,
  { width, height }: VennText,
  x: number,
  y: number,
): number {
  return circles.reduce((room, circle, i) => {
    if (circle.r <= 0) return room;
    const [dx, dy] = [Math.abs(x - circle.x), Math.abs(y - circle.y)];
    const free =
      mask & (1 << i)
        ? circle.r - Math.hypot(dx + width / 2, dy + height / 2)
        : Math.hypot(Math.max(0, dx - width / 2), Math.max(0, dy - height / 2)) - circle.r;
    return Math.min(room, free);
  }, Number.POSITIVE_INFINITY);
}

/** Where a text has the most room in a part. */
export function roomiest(circles: readonly VennCircle[], mask: VennMask, text: VennText) {
  const smallest = circles
    .filter(({ r }, i) => mask & (1 << i) && r > 0)
    .reduce((least, circle) => (circle.r < least.r ? circle : least), {
      x: 0,
      y: 0,
      r: Number.POSITIVE_INFINITY,
    });
  let best = { x: smallest.x, y: smallest.y, room: Number.NEGATIVE_INFINITY };
  const look = (x: number, y: number) => {
    const room = roomAt(circles, mask, text, x, y);
    // A hair more is float noise, and would push a text out of the middle.
    if (room > best.room + 1e-6 * smallest.r) best = { x, y, room };
  };
  look(smallest.x, smallest.y);
  const steps = 12;
  // First along the line through two middles, where the widest place of two circles is. A grid would only come near it.
  for (const [i, a] of circles.entries()) {
    for (const b of circles.slice(i + 1)) {
      for (let along = -2; along <= 3; along += 1 / 32) {
        look(a.x + (b.x - a.x) * along, a.y + (b.y - a.y) * along);
      }
    }
  }
  for (let i = -steps; i <= steps; i++) {
    for (let j = -steps; j <= steps; j++) {
      look(smallest.x + (i / steps) * smallest.r, smallest.y + (j / steps) * smallest.r);
    }
  }
  for (let step = smallest.r / steps; step > smallest.r / 400; ) {
    const { x, y, room } = best;
    for (const dx of [-step, 0, step]) for (const dy of [-step, 0, step]) look(x + dx, y + dy);
    if (best.room === room) step /= 2;
  }
  return best;
}

/** Fits circles into a box, writes their names around them, and each number into its part or beside it. */
export function vennPlot({
  circles,
  names,
  parts,
  width,
  height,
  line,
}: VennPlotOptions): VennPlot {
  const bounds = boundsOf(circles);
  const drawn = circles.map((circle, i) => ({ ...circle, i })).filter(({ r }) => r > 0);
  const upper = Math.min(...drawn.map(({ y }) => y));
  const largest = Math.max(...drawn.map(({ r }) => r));
  /** The third circle of a triangle has its name below. */
  const isBelow = drawn.map(({ y }) => y - upper > largest / 4);
  const band = line + GAP;
  const bands = band * (isBelow.includes(true) ? 2 : 1);
  const scale = Math.max(
    0.001,
    Math.min((width - 2 * GAP) / bounds.width, (height - bands - 2 * GAP) / bounds.height),
  );
  const moveX = (width - bounds.width * scale) / 2 - bounds.left * scale;
  const moveY = band + (height - bands - bounds.height * scale) / 2 - bounds.top * scale;
  const placed = circles.map(({ x, y, r }) => ({
    x: x * scale + moveX,
    y: y * scale + moveY,
    r: r * scale,
  }));

  const taken: { x: number; y: number; width: number; height: number }[] = [];
  /** The points of a line, close enough that no text fits between two. */
  const dotsOf = ({ x, y, toX, toY }: NonNullable<VennPlace["line"]>) => {
    const steps = Math.ceil(Math.hypot(toX - x, toY - y) / GAP);
    return Array.from({ length: steps }, (_, i) => ({
      x: x + ((toX - x) * i) / steps,
      y: y + ((toY - y) * i) / steps,
      width: 0,
      height: 0,
    }));
  };
  const places: VennPlace[] = [];
  for (const below of [false, true]) {
    const group = drawn.filter((_, k) => isBelow[k] === below).map(({ i }) => i);
    const most = width / Math.max(1, group.length) - 2 * GAP;
    const widths = group.map((i) => Math.min(most, names[i] as number));
    // Over what a set has for itself, which lies further out than its middle.
    const wished = group.map((i) => {
      const { x, r } = placed[i] as VennCircle;
      const own = roomiest(placed, 1 << i, { width: 0, height: 0 });
      const at = own.room > 0 ? own.x : x;
      return Math.min(x + r * 0.6, Math.max(x - r * 0.6, (x + at) / 2));
    });
    const half = widths.map((each) => each / 2);
    const xs = [...wished];
    const inOrder = group.map((_, k) => k).sort((a, b) => (xs[a] as number) - (xs[b] as number));
    // To the right until none lies on the one before it, and from the edge back. All of them together are no wider.
    let end = 0;
    for (const k of inOrder) {
      const reach = half[k] as number;
      xs[k] = Math.max(end + reach, xs[k] as number);
      end = xs[k] + reach + 2 * GAP;
    }
    end = width;
    for (const k of inOrder.reverse()) {
      const reach = half[k] as number;
      xs[k] = Math.min(end - reach, xs[k] as number);
      end = xs[k] - reach - 2 * GAP;
    }
    /** Half of what a name may take, for it can be wider than it was guessed: to the edge, or half of the way to the next. */
    const free = xs.map((x, k) =>
      xs.reduce(
        (least, other, j) =>
          j === k
            ? least
            : Math.min(
                least,
                (Math.abs(other - x) - (half[j] as number) + (half[k] as number) - GAP) / 2,
              ),
        Math.min(x, width - x),
      ),
    );
    group.forEach((i, k) => {
      const x = xs[k] as number;
      const { x: middle, y, r } = placed[i] as VennCircle;
      const reach = half[k] as number;
      const sign = below ? 1 : -1;
      // Just past whatever circle is the furthest out over the width of the name.
      const edge = Math.max(
        ...placed.map((circle) => {
          const dx = Math.max(0, Math.abs(circle.x - x) - reach);
          return dx < circle.r ? sign * circle.y + Math.sqrt(circle.r ** 2 - dx ** 2) : sign * y;
        }),
      );
      const at = Math.min(
        height - line / 2,
        Math.max(line / 2, sign * (edge + GAP / 2 + line / 2)),
      );
      const toX = Math.min(middle + r * 0.9, Math.max(middle - r * 0.9, x));
      const toY = y + sign * Math.sqrt(r ** 2 - (toX - middle) ** 2);
      const from = at - (sign * line) / 2;
      const near = Math.abs(from - toY) < line * 0.75 && Math.abs(toX - x) <= reach;
      places[i] = {
        x,
        y: at,
        width: 2 * (free[k] as number),
        line: near ? null : { x, y: from, toX, toY },
      };
      const own = places[i]?.line;
      taken.push(
        { x, y: at, width: widths[k] as number, height: line },
        ...(own ? dotsOf(own) : []),
      );
    });
  }

  // Those that lie inside first, for the others go around them.
  const spots = parts.map(({ mask, texts }): VennPartPlace => {
    const at = roomiest(placed, mask, { width: 0, height: 0 });
    for (const [choice, text] of texts.entries()) {
      const { x, y, room } = roomiest(placed, mask, text);
      const isFree = taken.every(
        (box) =>
          Math.abs(box.x - x) > (box.width + text.width) / 2 ||
          Math.abs(box.y - y) > (box.height + text.height) / 2,
      );
      if (room >= 1 && isFree) {
        taken.push({ x, y, ...text });
        return { at, text: { x, y, width: text.width, line: null, choice } };
      }
    }
    return { at, text: null };
  });
  parts.forEach(({ texts }, k) => {
    const spot = spots[k] as VennPartPlace;
    const text = texts[texts.length - 1];
    if (spot.text || !text) return;
    const { at } = spot;
    let shortest = width;
    for (let angle = 0; angle < 24; angle++) {
      const [cos, sin] = [Math.cos((angle * Math.PI) / 12), Math.sin((angle * Math.PI) / 12)];
      for (let length = line; length < shortest; length += GAP) {
        const [x, y] = [at.x + cos * length, at.y + sin * length];
        const fits =
          x >= text.width / 2 &&
          x <= width - text.width / 2 &&
          y >= text.height / 2 &&
          y <= height - text.height / 2 &&
          roomAt(placed, 0, text, x, y) >= GAP / 2 &&
          taken.every(
            (box) =>
              Math.abs(box.x - x) > (box.width + text.width) / 2 + GAP ||
              Math.abs(box.y - y) > (box.height + text.height) / 2,
          );
        if (!fits) continue;
        // The line ends at the edge of the text.
        const back = Math.min(
          (text.width / 2 + 2) / Math.max(1e-9, Math.abs(cos)),
          text.height / 2 / Math.max(1e-9, Math.abs(sin)),
        );
        const line = { x: x - cos * back, y: y - sin * back, toX: at.x, toY: at.y };
        // Nothing further out this way is any better, if a text lies under the line.
        const crosses = dotsOf(line).some((dot) =>
          taken.some(
            (box) =>
              box.width > 0 &&
              Math.abs(box.x - dot.x) < box.width / 2 &&
              Math.abs(box.y - dot.y) < box.height / 2,
          ),
        );
        if (crosses) break;
        shortest = length;
        spot.text = {
          x,
          y,
          width: text.width,
          line,
          choice: texts.length - 1,
        };
        break;
      }
    }
    if (spot.text?.line) {
      taken.push({ ...spot.text, height: text.height }, ...dotsOf(spot.text.line));
    }
  });
  return { circles: placed, names: places, parts: spots };
}

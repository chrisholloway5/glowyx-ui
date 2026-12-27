import { pointOnCircle } from "./arc-path.js";
import { valueScale } from "./chart-scales.js";
import {
  exactFormat,
  type Point,
  round,
  smoothSegments,
  tickFormat,
  valueFormat,
} from "./chart-utils.js";

// Where the values of a radar chart lie. A radius is in percent of the rim's, and everything turns around 0,0.

export interface RadarScaleOptions {
  /** The value in the middle. Without it zero, or the next round one below values under zero. */
  min: number | undefined;
  /** The value at the rim. Without it the next round one. */
  max: number | undefined;
  /** About how many rings. */
  rings: number;
  /** A maximum for each spoke, where each has a scale of its own from zero. */
  maxima: readonly (number | null)[] | undefined;
  locale: Intl.LocalesArgument;
  format: Intl.NumberFormatOptions | undefined;
}

export interface RadarScale {
  /** How far out a value lies: 0 in the middle, 1 at the rim. Null where the spoke has no scale. */
  shareOf: (value: number, row: number) => number | null;
  rings: { fraction: number; text: string }[];
}

const count = (rings: number) => Math.min(20, Math.max(1, Math.round(rings) || 1));

/** One scale for all spokes, or one for each. */
export function radarScale(
  values: readonly (number | null)[],
  { min, max, rings, maxima, locale, format }: RadarScaleOptions,
): RadarScale {
  if (maxima) {
    const percent = valueFormat(locale, { style: "percent", maximumFractionDigits: 0 });
    const steps = count(rings);
    return {
      shareOf: (value, row) => {
        const most = maxima[row] ?? 0;
        return most > 0 ? value / most : null;
      },
      rings: Array.from({ length: steps }, (_, i) => {
        const fraction = (i + 1) / steps;
        return { fraction, text: percent.format(fraction) };
      }),
    };
  }
  const { domain, ticks, at } = valueScale(values, { min, max, ticks: count(rings) });
  const [low, high] = domain;
  const { format: write } = tickFormat((ticks[1] ?? high) - (ticks[0] ?? low), locale, format);
  const drawn = ticks
    .filter((tick) => tick > low)
    .map((tick) => ({ fraction: at(tick) / 100, text: write(tick) }));
  // A maximum that is no round number has a ring all the same.
  if ((drawn[drawn.length - 1]?.fraction ?? 0) < 1 - 1e-9) {
    drawn.push({ fraction: 1, text: exactFormat([low, high], locale, format).format(high) });
  }
  return { shareOf: (value) => at(value) / 100, rings: drawn };
}

export interface RadarPaths {
  /** The outline, "" where no two values lie side by side. */
  line: string;
  /** What it encloses. Beside a gap that is the slice down to the middle. */
  area: string;
}

/**
 * The curve through values on neighbouring spokes. Between two of them its radius stays between theirs, and equal ones
 * are joined by the circle they lie on: that is why it bends in angle and radius and not in x and y.
 */
function bend(points: readonly Point[], from: number, to: number): string {
  let path = "";
  for (const { from: a, c1, c2, to: b } of smoothSegments(points).slice(from, to)) {
    const sweep = ((b.x - a.x) * Math.PI) / 180;
    // With this length a stretch of a circle comes out as one.
    const length = (4 / 3) * Math.tan(sweep / 4);
    const handle = (end: Point, control: Point, way: 1 | -1) => {
      const slope = (((control.y - end.y) / (control.x - end.x)) * 180) / Math.PI;
      const out = pointOnCircle(end.x, end.y + way * length * slope);
      const along = pointOnCircle(end.x + 90, end.y * way * length);
      return `${round(out.x + along.x)} ${round(out.y + along.y)}`;
    };
    const end = pointOnCircle(b.x, b.y);
    path += `C${handle(a, c1, 1)} ${handle(b, c2, -1)} ${end.x} ${end.y}`;
  }
  return path;
}

/**
 * The outline of one series over three spokes or more, clockwise from the top. A missing value breaks it: nothing is
 * drawn to it, and nothing past it.
 */
export function radarPaths(
  radii: readonly (number | null)[],
  curve: "linear" | "smooth",
): RadarPaths {
  const spokes = radii.length;
  /** The value on a spoke, counted on past the last one and back past the first. */
  const at = (i: number): Point => ({
    x: (i * 360) / spokes,
    y: radii[((i % spokes) + spokes) % spokes] as number,
  });
  const write = (points: readonly Point[], from = 0, to = points.length - 1) => {
    const start = pointOnCircle(points[from]?.x ?? 0, points[from]?.y ?? 0);
    const rest =
      curve === "smooth"
        ? bend(points, from, to)
        : points
            .slice(from + 1, to + 1)
            .map(({ x, y }) => pointOnCircle(x, y))
            .map(({ x, y }) => `L${x} ${y}`)
            .join("");
    return `M${start.x} ${start.y}${rest}`;
  };

  const gap = radii.indexOf(null);
  if (gap < 0) {
    // Two spokes more at both ends, so that the curve closes without a corner.
    const around = Array.from({ length: spokes + 5 }, (_, i) => at(i - 2));
    const line = `${write(around, 2, spokes + 2)}Z`;
    return { line, area: line };
  }
  const paths = { line: "", area: "" };
  let run: Point[] = [];
  // Once round from the first gap to itself.
  for (let i = gap + 1; i <= gap + spokes; i++) {
    if ((radii[i % spokes] ?? null) !== null) {
      run.push(at(i));
      continue;
    }
    if (run.length > 1) {
      const line = write(run);
      paths.line += line;
      paths.area += `${line}L0 0Z`;
    }
    run = [];
  }
  return paths;
}

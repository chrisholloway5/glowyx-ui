/** A stretch of a scale that says what a value means. It reaches from the band before it up to `to`. */
export interface MeasureBand {
  /** Where the band ends. A value right on it belongs to the next band. */
  to: number;
  /** What a value in it is, such as "Good". It is read out with the value, so a colour never says it alone. */
  label: string;
  tone: "neutral" | "success" | "warning" | "error";
}

export interface MeasureScaleOptions {
  /** Default 0. */
  min?: number | undefined;
  /** Default 100. */
  max?: number | undefined;
  /** For several pointers on one scale, ask for a scale for each. */
  value?: number | null | undefined;
  target?: number | null | undefined;
  /** In any order. */
  bands?: readonly MeasureBand[] | undefined;
  /** The numbers to mark, or about how many round ones to pick. Default none. */
  ticks?: number | readonly number[] | undefined;
}

/** Every place is a fraction of the way from `min` to `max`, 0 to 1. */
export interface MeasureScale {
  /** Where the value stands, held at the ends; null without a value or a scale, when the chart shows its noValueLabel. */
  fraction: number | null;
  /** The value held between the ends, for `aria-valuenow` alone: every text gives the true one. */
  clamped: number | null;
  /** The end that the value lies past. */
  overflow: "below" | "above" | null;
  /** Where a fill begins: at zero, or at the end nearest to it. */
  origin: number;
  target: number | null;
  /** The band the value is in: the last one before the end that it lies past. */
  band: MeasureBand | null;
  /** The whole scale from 0 to 1, stretch by stretch. A rest that no band covers is neutral and has none. */
  bands: { start: number; end: number; band: MeasureBand | null }[];
  ticks: { value: number; at: number }[];
}

/** Past this many, marks are a grey stripe. */
const MOST_TICKS = 100;

const isNumber = (value: number | null | undefined): value is number =>
  typeof value === "number" && Number.isFinite(value);

const byEnd = (bands: readonly MeasureBand[]) =>
  bands.filter(({ to }) => !Number.isNaN(to)).sort((a, b) => a.to - b.to);

/**
 * The band that a value is in, or null for none. A value on a border belongs to the band above it, and at the end of
 * the last one to that.
 */
export function bandOf(
  value: number | null | undefined,
  bands: readonly MeasureBand[],
): MeasureBand | null {
  if (!isNumber(value)) return null;
  const sorted = byEnd(bands);
  return sorted.find(({ to }) => value < to) ?? sorted.find(({ to }) => value === to) ?? null;
}

/** What a round step begins with. 2.5 comes last: it needs a decimal more, so it has to come nearer to the count. */
const ROUND = [1, 2, 5, 2.5];

/** Round numbers from `min` to `max`, both counted in where they are round themselves: as near to `count` as steps allow. */
function roundNumbers(min: number, max: number, count: number): number[] {
  const wanted = Math.min(MOST_TICKS, Math.floor(count));
  if (!(wanted > 0)) return [];
  // Each part on its own, so that the widest scale isn't Infinity.
  const power = Math.floor(Math.log10(max / wanted - min / wanted));
  let best = { off: Number.POSITIVE_INFINITY, step: 1, first: 0, last: -1 };
  for (const exponent of [power - 1, power, power + 1]) {
    for (const figure of ROUND) {
      // Read as text: a power of ten worked out differs in its last digit between browsers.
      const step = Number(`${figure}e${exponent}`);
      if (!(step > 0 && Number.isFinite(step))) continue;
      const first = Math.ceil(min / step - 1e-9);
      const last = Math.floor(max / step + 1e-9);
      // Twice as many is as far off as half as many.
      const off = Math.abs(Math.log((last - first + 1) / wanted));
      if (off < best.off - 1e-9) best = { off, step, first, last };
    }
  }
  return Array.from({ length: best.last - best.first + 1 }, (_, i) =>
    Number(((best.first + i) * best.step).toPrecision(15)),
  );
}

/** Places a value, its target, its bands and its ticks on a line or an arc from `min` to `max`. */
export function measureScale({
  min = 0,
  max = 100,
  value,
  target,
  bands = [],
  ticks = [],
}: MeasureScaleOptions): MeasureScale {
  if (!(isNumber(min) && isNumber(max) && min < max)) {
    return {
      fraction: null,
      clamped: null,
      overflow: null,
      origin: 0,
      target: null,
      band: null,
      bands: [],
      ticks: [],
    };
  }
  const hold = (at: number) => Math.min(max, Math.max(min, at));
  // In halves, so that the widest scale isn't Infinity.
  const place = (at: number) => (hold(at) / 2 - min / 2) / (max / 2 - min / 2);

  const sorted = byEnd(bands);
  const stretches: MeasureScale["bands"] = [];
  let start = 0;
  for (const band of sorted) {
    const end = place(band.to);
    if (end <= start) continue;
    stretches.push({ start, end, band });
    start = end;
  }
  if (stretches.length > 0 && start < 1) stretches.push({ start, end: 1, band: null });

  const marks =
    typeof ticks === "number"
      ? roundNumbers(min, max, ticks)
      : ticks.filter((tick) => isNumber(tick) && tick >= min && tick <= max);

  const known = isNumber(value);
  const clamped = known ? hold(value) : null;
  return {
    fraction: known ? place(value) : null,
    clamped,
    overflow: !known || value === clamped ? null : value < min ? "below" : "above",
    origin: place(0),
    target: isNumber(target) ? place(target) : null,
    band: bandOf(clamped, sorted),
    bands: stretches,
    ticks: [...new Set(marks)]
      .sort((a, b) => a - b)
      .map((tick) => ({ value: tick, at: place(tick) })),
  };
}

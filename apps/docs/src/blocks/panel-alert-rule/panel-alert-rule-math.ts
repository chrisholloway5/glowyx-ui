export interface FigurePoint {
  /** An ISO time, or milliseconds. */
  at: string | number;
  /** `null` where nobody knows it. */
  value: number | null;
}

export interface RingRule {
  direction: "above" | "below";
  limit: number;
  /** For how long it has to hold before it rings. */
  minutes: number;
  /** From where on it is quiet again, so that a figure that swings rings once. Default: the limit. */
  back?: number | undefined;
  /** Whether a gap in the figures rings too. */
  noNews?: boolean | undefined;
}

export interface Ring {
  from: number;
  to: number;
}

const timeOf = (at: string | number) => (typeof at === "number" ? at : Date.parse(at));

/** The usual step between two points: the middle one of all steps. */
export function stepOf(times: readonly number[]) {
  const steps = times
    .slice(1)
    .map((time, index) => time - (times[index] ?? time))
    .filter((step) => step > 0)
    .sort((a, b) => a - b);
  // Of an even number the lower one, so that few points don't take a gap for the usual.
  return steps[Math.floor((steps.length - 1) / 2)] ?? 0;
}

/** The way back that counts: one on the wrong side of the limit would never let it rest, or never keep it ringing. */
export function backOf({ direction, limit, back = limit }: RingRule) {
  return direction === "below" ? Math.max(back, limit) : Math.min(back, limit);
}

/** A step for a range that people count in: 1, 2 or 5, by tens, and about a hundredth of it. */
export function handyStep(range: number) {
  const raw = range / 100;
  const ten = 10 ** Math.floor(Math.log10(raw));
  const times = raw / ten;
  return (times < 1.5 ? 1 : times < 3.5 ? 2 : times < 7.5 ? 5 : 10) * ten;
}

/** How many digits after the point a step has: 2 for 0.05. */
export const digitsOf = (step: number) =>
  Math.min(12, Math.max(0, -Math.floor(Math.log10(step) + 1e-9)));

/** The nearest whole number of steps, without the rest that a float leaves: 0.3, and not 0.30000000000000004. */
export const snap = (value: number, step: number, round = Math.round) =>
  Number((round(value / step) * step).toFixed(digitsOf(step)));

/** The figures in order of time, without those whose time can't be read. What is no number is unknown. */
export function inOrder(points: readonly FigurePoint[]) {
  return points
    .map(({ at, value }) => ({ at: timeOf(at), value: Number.isFinite(value) ? value : null }))
    .filter((point) => Number.isFinite(point.at))
    .sort((a, b) => a.at - b.at);
}

/**
 * When the rule would have rung. A value holds until the next point. Where points are missing, more
 * than twice the usual step apart or without a value, nobody knows the figure: what has begun ends
 * there, and with `noNews` a gap of the rule's time or more rings by itself, also one that is there at the
 * start or goes on to the last point.
 */
export function wouldRing(points: readonly FigurePoint[], rule: RingRule): Ring[] {
  const sorted = inOrder(points);
  const step = stepOf(sorted.map((point) => point.at));
  const wait = rule.minutes * 60_000;
  const below = rule.direction === "below";
  const back = backOf(rule);
  const breaks = (value: number) => (below ? value < rule.limit : value > rule.limit);
  const rests = (value: number) => (below ? value >= back : value <= back);

  const rings: Ring[] = [];
  let since: number | null = null;
  /** The last time with a value. */
  let known: number | null = null;
  let isRinging = false;
  const end = (at: number) => {
    if (since !== null && (isRinging || at - since >= wait))
      rings.push({ from: since + wait, to: at });
    since = null;
    isRinging = false;
  };
  /** Nobody has known it from one time to the other. */
  const miss = (from: number, to: number) => {
    if (step === 0 || to - from <= step * 2) return;
    end(from);
    if (rule.noNews && to - from >= wait) rings.push({ from: from + wait, to });
  };
  for (const { at, value } of sorted) {
    if (value === null) continue;
    miss(known ?? sorted[0]?.at ?? at, at);
    known = at;
    // The last value has held until now, so it may have begun to ring between the two points.
    if (since !== null && at - since >= wait) isRinging = true;
    // What has not rung yet ends on the limit; the next breach begins anew.
    if (since === null) since = breaks(value) ? at : null;
    else if (isRinging ? rests(value) : !breaks(value)) end(at);
  }
  if (known !== null) {
    miss(known, sorted.at(-1)?.at ?? known);
    end(known);
  }
  return rings;
}

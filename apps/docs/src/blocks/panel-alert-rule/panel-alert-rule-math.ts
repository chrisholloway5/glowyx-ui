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
function stepOf(times: readonly number[]) {
  const steps = times
    .slice(1)
    .map((time, index) => time - (times[index] ?? time))
    .filter((step) => step > 0)
    .sort((a, b) => a - b);
  // Of an even number the lower one, so that few points don't take a gap for the usual.
  return steps[Math.floor((steps.length - 1) / 2)] ?? 0;
}

/** The figures in order of time, without those whose time can't be read. */
export function inOrder(points: readonly FigurePoint[]) {
  return points
    .map((point) => ({ at: timeOf(point.at), value: point.value }))
    .filter((point) => Number.isFinite(point.at))
    .sort((a, b) => a.at - b.at);
}

/**
 * When the rule would have rung. A value holds until the next point. Where points are missing, more
 * than twice the usual step apart or without a value, nobody knows the figure: what has begun ends
 * there, and with `noNews` a gap of the rule's time or more rings by itself.
 */
export function wouldRing(points: readonly FigurePoint[], rule: RingRule): Ring[] {
  const sorted = inOrder(points);
  const step = stepOf(sorted.map((point) => point.at));
  const wait = rule.minutes * 60_000;
  const below = rule.direction === "below";
  const given = rule.back ?? rule.limit;
  // A way back on the wrong side would never let it rest, or never keep it ringing.
  const back = below ? Math.max(given, rule.limit) : Math.min(given, rule.limit);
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
  for (const { at, value } of sorted) {
    const isGap = known !== null && step > 0 && at - known > step * 2;
    if (value === null) continue;
    if (isGap && known !== null) {
      end(known);
      if (rule.noNews && at - known >= wait) rings.push({ from: known + wait, to: at });
    }
    known = at;
    if (since === null) {
      if (breaks(value)) since = at;
    } else if (isRinging ? rests(value) : !breaks(value)) {
      end(at);
      // What has not rung yet ends on the limit; the next breach begins anew.
    }
    if (since !== null && at - since >= wait) isRinging = true;
  }
  if (known !== null) end(known);
  return rings;
}

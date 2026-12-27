import { readTime, type TimeValue } from "./chart-time.js";

const HOUR = 3_600_000;

export interface ErrorBudgetPoint {
  at: TimeValue;
  /** Bad minutes or failed requests since the point before. */
  bad: number;
  /** All minutes or requests since the point before. */
  total: number;
}

export interface ErrorBudgetOptions {
  /** The share that has to be good, such as 0.999. */
  target: number;
  /** A day without a time is its beginning: all of May goes to "2026-06-01". */
  window: { from: TimeValue; to: TimeValue };
  /** In any order. One without numbers is left out, so its time counts as not measured. */
  points: readonly ErrorBudgetPoint[];
  /** Up to when to reckon. Default the time of the last point. */
  now?: TimeValue | undefined;
  /** Minutes are allowed out of the whole window; requests out of as many as this pace will bring. Default "minutes". */
  unit?: "minutes" | "requests" | undefined;
  /** The stretches before `now` to watch, in hours. Default 1 hour at 14.4 times and 6 hours at 6 times. */
  burn?: readonly { over: number; warnAt: number }[] | undefined;
  /** Where a day or a time without an offset is, as an IANA name. Default "UTC". */
  timeZone?: string | undefined;
}

export interface ErrorBudgetResult {
  allowed: number;
  used: number;
  /** Below zero once more than allowed is used. */
  left: number;
  /** How fast the budget goes: 1 lasts exactly to the end. Null where nothing is allowed or no time has passed. */
  pace: number | null;
  /** When it is used up, if that is inside the window: a time that was, or one that will be at this pace. */
  goneAt: number | null;
  /** Too little of the window has passed, or been measured, to say when it will be gone. */
  early: boolean;
  /** The share of the time up to `now` that the points speak of. Null for requests, and where no time has passed. */
  measured: number | null;
  /** Each rate is times the even pace, or null where the points are too far apart to tell, or there are none. */
  burn: { over: number; rate: number | null; warn: boolean }[];
}

/** Without the noise of floating point: a promise of 99.9 % allows 43.2 minutes of 30 days. */
const tidy = (n: number) => Number(n.toPrecision(12));

/** The points of a window up to `now`, in order of time, each with the time of the one before it. */
export function budgetPoints({
  window,
  points,
  now,
  timeZone,
}: Pick<ErrorBudgetOptions, "window" | "points" | "now" | "timeZone">) {
  const read = points
    .map(({ at, bad, total }) => ({ at: readTime(at, timeZone), bad, total }))
    .filter((p): p is { at: number; bad: number; total: number } => p.at !== null)
    .sort((a, b) => a.at - b.at);
  const from = readTime(window.from, timeZone);
  const to = readTime(window.to, timeZone);
  if (from === null || to === null) return { start: 0, end: 0, until: 0, within: [] };
  const end = Math.max(from, to);
  const last = readTime(now, timeZone) ?? read.at(-1)?.at ?? from;
  const until = Math.min(end, Math.max(from, last));
  const within = read
    .map((p, i) => ({ ...p, since: Math.max(from, read[i - 1]?.at ?? from) }))
    .filter((p) => p.at >= from && p.at <= until)
    .filter((p) => Number.isFinite(p.bad) && Number.isFinite(p.total));
  return { start: from, end, until, within };
}

/** How much failure a window allows, how much of it is used, and how fast it goes. */
export function errorBudget({
  target,
  unit = "minutes",
  burn = [
    { over: 1, warnAt: 14.4 },
    { over: 6, warnAt: 6 },
  ],
  ...options
}: ErrorBudgetOptions): ErrorBudgetResult {
  const { start, end, until, within } = budgetPoints(options);
  const length = end - start;
  const elapsed = until - start;
  const share = Math.max(0, tidy(1 - target));
  const sum = (list: typeof within, key: "bad" | "total") =>
    list.reduce((all, p) => all + p[key], 0);
  const used = tidy(sum(within, "bad"));
  const total = sum(within, "total");
  const whole = unit === "minutes" ? length / 60_000 : elapsed > 0 ? (total * length) / elapsed : 0;
  const allowed = tidy(share * whole);
  // Without traffic nobody knows how many requests may fail: that isn't a promise that allows none.
  const early = elapsed < length / 100 || elapsed === 0 || (share > 0 && allowed === 0);

  let goneAt: number | null = null;
  if (used >= allowed) {
    let spent = 0;
    goneAt =
      within.find((p) => {
        spent += p.bad;
        return p.bad > 0 && tidy(spent) >= allowed;
      })?.at ?? null;
  } else if (!early) {
    const at = start + (elapsed * allowed) / used;
    goneAt = at < end ? at : null;
  }

  return {
    allowed,
    used,
    left: tidy(allowed - used),
    pace: allowed > 0 && elapsed > 0 ? tidy(used / allowed / (elapsed / length)) : null,
    goneAt,
    early,
    measured: unit === "minutes" && elapsed > 0 ? tidy(total / (elapsed / 60_000)) : null,
    burn: burn.map(({ over, warnAt }) => {
      const recent = within.filter((p) => p.at > until - over * HOUR);
      const total = sum(recent, "total");
      const bad = sum(recent, "bad");
      // Points a day apart say nothing of the last hour.
      const span = (recent.at(-1)?.at ?? 0) - (recent[0]?.since ?? 0);
      const rate =
        share > 0 && total > 0 && span <= over * HOUR * 1.5 ? tidy(bad / total / share) : null;
      return { over, rate, warn: share > 0 ? rate !== null && rate >= warnAt : bad > 0 };
    }),
  };
}

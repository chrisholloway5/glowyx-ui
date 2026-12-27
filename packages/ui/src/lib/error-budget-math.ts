import { readTime, type TimeValue } from "./chart-time.js";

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
  window: { from: TimeValue; to: TimeValue };
  points: readonly ErrorBudgetPoint[];
  /** Up to when to reckon. Default the end of the window. */
  now?: TimeValue | undefined;
  /** Minutes are allowed out of the whole window; requests out of as many as this pace will bring. Default "minutes". */
  unit?: "minutes" | "requests" | undefined;
  /** The stretches before `now` to watch, in hours. Default 1 hour at 14.4 times and 6 hours at 6 times. */
  burn?: readonly { over: number; warnAt: number }[] | undefined;
}

export interface ErrorBudgetResult {
  allowed: number;
  used: number;
  /** Below zero once more than allowed is used. */
  left: number;
  /** How fast the budget goes: 1 lasts exactly to the end. 0 where nothing is allowed or no time has passed. */
  pace: number;
  /** When it is used up, if that is inside the window: a time that was, or one that will be at this pace. */
  goneAt: number | null;
  /** Too little of the window has passed to say when it will be gone. */
  early: boolean;
  burn: { over: number; rate: number; warn: boolean }[];
}

/** Without the noise of floating point: a promise of 99.9 % allows 43.2 minutes of 30 days. */
const tidy = (n: number) => Number(n.toPrecision(12));

/** The points of a window up to `now`, in order of time. */
export function budgetPoints({
  window,
  points,
  now,
}: Pick<ErrorBudgetOptions, "window" | "points" | "now">) {
  const start = readTime(window.from) ?? 0;
  const end = Math.max(start, readTime(window.to) ?? start);
  const until = Math.min(end, readTime(now) ?? end);
  const within = points
    .map(({ at, bad, total }) => ({ at: readTime(at), bad: bad || 0, total: total || 0 }))
    .filter((p): p is { at: number; bad: number; total: number } => p.at !== null)
    .filter((p) => p.at >= start && p.at <= until)
    .sort((a, b) => a.at - b.at);
  return { start, end, until: Math.max(start, until), within };
}

/** How much failure a window allows, how much of it is used, and how fast it goes. */
export function errorBudget({
  target,
  window,
  points,
  now,
  unit = "minutes",
  burn = [
    { over: 1, warnAt: 14.4 },
    { over: 6, warnAt: 6 },
  ],
}: ErrorBudgetOptions): ErrorBudgetResult {
  const { start, end, until, within } = budgetPoints({ window, points, now });
  const length = end - start;
  const elapsed = until - start;
  const share = Math.max(0, tidy(1 - target));
  const sum = (list: typeof within, key: "bad" | "total") =>
    list.reduce((all, p) => all + p[key], 0);
  const used = tidy(sum(within, "bad"));
  const whole =
    unit === "minutes"
      ? length / 60_000
      : elapsed > 0
        ? (sum(within, "total") * length) / elapsed
        : 0;
  const allowed = tidy(share * whole);
  const early = elapsed < length / 100 || elapsed === 0;

  let goneAt: number | null = null;
  if (used > 0 && used >= allowed) {
    let spent = 0;
    goneAt =
      within.find((p) => {
        spent += p.bad;
        return p.bad > 0 && tidy(spent) >= allowed;
      })?.at ?? null;
  } else if (used > 0 && !early) {
    const at = start + (elapsed * allowed) / used;
    goneAt = at < end ? at : null;
  }

  return {
    allowed,
    used,
    left: tidy(allowed - used),
    pace: allowed > 0 && elapsed > 0 ? tidy(used / allowed / (elapsed / length)) : 0,
    goneAt,
    early,
    burn: burn.map(({ over, warnAt }) => {
      const recent = within.filter((p) => p.at > until - over * 3_600_000);
      const total = sum(recent, "total");
      const bad = sum(recent, "bad");
      const rate = share > 0 && total > 0 ? tidy(bad / total / share) : 0;
      return { over, rate, warn: share > 0 ? rate >= warnAt : bad > 0 };
    }),
  };
}

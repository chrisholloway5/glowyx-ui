import type { Reason } from "@/components/payment-failed/payment-failed-data";
import { planOf, plans, tax } from "@/content/plans";
import { inside, site } from "@/content/site";
import type { PlanChoice, PlanQuote } from "@/lib/acts";

/*
 * What a change of plan costs today. It counts in pence, since 0.1 + 0.2 isn't 0.3 for a computer, and in days on
 * the calendar of the site. A payment service does all of this for you: ask it, and show what it says.
 */

export interface Missing {
  /** The number of the bill, and the plan that it was for. */
  bill: string;
  plan: string;
  /** In pence. */
  amount: number;
  reason: Reason;
  /** The days on which it was tried, the first one first. */
  tries: string[];
  /** The day of the next try by itself, or `null` when there is none left. */
  nextTry: string | null;
  /** The last day on which everything goes on without it. */
  until: string;
  /** Once the plan has stopped over it: how it was, so that it comes back as nothing else. */
  stopped?: Pick<KeptPlan, "plan" | "period" | "seats" | "status" | "coming">;
}

export interface KeptPlan extends PlanChoice {
  status: "trial" | "active" | "failed" | "ending" | "free";
  /** Nothing was paid for these days. It stays so while a trial that somebody has ended runs out. */
  isTrial: boolean;
  /** The days between which it is paid, or tried: "2026-06-15". The last one is the first of the next period. */
  from: string;
  to: string;
  /** The day of the month on which it is paid. The 31st comes back after a February. */
  anchor: number;
  /** What is over from an earlier payment, in pence. */
  credit: number;
  /** The payment that a bill is waiting for. */
  missing: Missing | null;
  coming: (PlanChoice & { date: string }) | null;
}

const DAY = 86_400_000;

export const penceOf = (amount: string) => Math.round(Number(amount) * 100);
export const amountOf = (pence: number) => (pence / 100).toFixed(2);

const calendar = new Intl.DateTimeFormat("en-CA", { timeZone: site.timeZone, dateStyle: "short" });
/** The day at a moment, on the clock of the site: "2026-06-18". */
export const dayOf = (at: number) => calendar.format(at);

/** The same day in words, as it stands in mails. */
export const dayInWords = (day: string) =>
  new Intl.DateTimeFormat(site.locale, { dateStyle: "long", timeZone: "UTC" }).format(
    Date.parse(day),
  );

const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY);

/** The same day a month or a year later, or the last one of a month that is too short for it. */
export function periodAfter(day: string, period: PlanChoice["period"], anchor: number): string {
  const [year = 0, month = 1] = day.split("-").map(Number);
  const next = month - 1 + (period === "year" ? 12 : 1);
  const last = new Date(Date.UTC(year, next + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, next, Math.min(anchor, last))).toISOString().slice(0, 10);
}

/** The same day some months before, for the bills of the sample. */
export function monthsBefore(day: string, count: number): string {
  const [year = 0, month = 1, date = 1] = day.split("-").map(Number);
  const last = new Date(Date.UTC(year, month - count, 0)).getUTCDate();
  const at = Date.UTC(year, month - 1 - count, Math.min(date, last));
  return new Date(at).toISOString().slice(0, 10);
}

export const priceOf = ({ plan, period, seats }: PlanChoice) =>
  penceOf(planOf(plan)?.prices[period] ?? "0") * seats;

/** How a plan stands that goes on: it may be a trial still, or a payment may be missing for it. */
export const goingOn = ({ isTrial, missing }: Pick<KeptPlan, "isTrial" | "missing">) =>
  isTrial ? "trial" : missing ? "failed" : "active";

/** The last day of what is there: a missing payment may end it sooner. */
export const lastDayOf = ({ missing, to }: Pick<KeptPlan, "missing" | "to">) =>
  missing && missing.until < to ? missing.until : to;

export const isSameChoice = (one: PlanChoice, other: PlanChoice) =>
  one.plan === other.plan &&
  one.seats === other.seats &&
  // What costs nothing is paid neither by the month nor by the year.
  (one.period === other.period || priceOf(one) + priceOf(other) === 0);

const totalOf = (lines: Sum["lines"]) => lines.reduce((sum, { amount }) => sum + amount, 0);

const people = (count: number) => (count === 1 ? "1 person" : `${count} people`);
const nameOf = (choice: PlanChoice) => planOf(choice.plan)?.name ?? choice.plan;

/** What the new plan has no more, or less of. */
function lossesOf(from: string, to: string): string[] {
  if (plans.findIndex(({ id }) => id === to) >= plans.findIndex(({ id }) => id === from)) return [];
  const after = planOf(to)?.features ?? [];
  return (planOf(from)?.features ?? [])
    .filter(({ included = true }) => included)
    .flatMap(({ text, value }) => {
      const next = after.find((each) => each.text === text);
      if (!next || next.included === false) return [text];
      return next.value !== value ? [`${text}: ${next.value ?? ""} in place of ${value}`] : [];
    });
}

export interface Sum {
  quote: PlanQuote;
  /** In pence. */
  dueNow: number;
  /** `isMissing`: it is paid with the same payment, and has a bill of its own already. */
  lines: { text: string; amount: number; isMissing?: true }[];
  /** What there is once it is paid. */
  after: KeptPlan;
}

/** `there`: how many people are in the place. */
export function sumOf(now: KeptPlan, wanted: PlanChoice, there: number, today: string): Sum {
  const choice = { plan: wanted.plan, period: wanted.period, seats: wanted.seats };
  const { isTrial } = now;
  const before = isTrial ? 0 : priceOf(now);
  const full = priceOf(choice);
  const isLonger = choice.period === "year" && now.period === "month";
  const isShorter = choice.period === "month" && now.period === "year";
  // A free plan has no period that would have to run out first.
  const isFree = now.status === "free" && full === 0;
  const isNow = before === 0 ? full > 0 : full > 0 && !isShorter && (isLonger || full >= before);
  const { most = 0, name = "" } = planOf(choice.plan) ?? {};
  const over =
    there > most
      ? [
          {
            text: `${people(there)} are in the place, and ${name} is for ${most} at most.`,
            action: "See who is in it",
            href: inside.members.href,
          },
        ]
      : [];
  const losses = lossesOf(now.plan, choice.plan);
  const kept = { ...now, coming: null };

  let lines: Sum["lines"] = [];
  let after: KeptPlan;
  let next: { amount: number; date: string } | null;
  if (isFree) {
    after = { ...kept, ...choice };
    next = null;
  } else if (!isNow) {
    // What was paid for is used up first.
    after = {
      ...kept,
      status: now.status === "ending" ? goingOn(now) : now.status,
      coming: { ...choice, date: now.to },
    };
    next = full > 0 ? { amount: full, date: now.to } : null;
  } else if (isTrial) {
    after = { ...kept, ...choice, status: goingOn(now) };
    next = { amount: full, date: now.to };
  } else {
    const length = daysBetween(now.from, now.to);
    const left = Math.max(0, daysBetween(today, now.to));
    const isNewPeriod = before === 0 || isLonger;
    // One that has stopped was paid for as soon as its bill is, and that is paid along with this.
    const { missing } = now;
    const isStopped = now.status === "free" && missing !== null;
    const unused = Math.round(((isStopped ? missing.amount : before) * left) / length);
    const price = isNewPeriod ? full : Math.round((full * left) / length);
    const days = isNewPeriod ? `for a ${choice.period}` : `for ${left} of ${length} days`;
    // Whoever takes back an end, or a change that was to come, buys nothing.
    if (!isSameChoice(now, choice)) {
      lines = [{ text: `${name} for ${people(choice.seats)}, ${days}`, amount: price }];
      if (unused > 0) {
        const was = (isStopped && missing.stopped) || now;
        const old = `${nameOf(was)} for ${people(was.seats)}, ${left} unused days`;
        lines.push({ text: old, amount: -unused });
      }
    }
    if (missing) {
      const { amount } = missing;
      lines.push({ text: "The payment that is still missing", amount, isMissing: true });
    }
    const credit = Math.max(0, now.credit - totalOf(lines));
    // So each bill comes to what was paid with it, and what is left over stands on two of them: where it stays, and
    // where it is used.
    if (lines.length > 0) {
      if (now.credit > 0) lines.push({ text: "Left over from before", amount: -now.credit });
      if (credit > 0) lines.push({ text: "Stays for the next bills", amount: credit });
    }
    const from = isNewPeriod ? today : now.from;
    const anchor = isNewPeriod ? Number(today.slice(8)) : now.anchor;
    const to = isNewPeriod ? periodAfter(today, choice.period, anchor) : now.to;
    after = { ...kept, ...choice, status: "active", missing: null, from, to, anchor, credit };
    next = { amount: Math.max(0, full - credit), date: to };
  }

  const dueNow = totalOf(lines);
  return {
    dueNow,
    lines,
    after,
    quote: {
      startsAt: isNow || isFree ? "now" : now.to,
      lines: lines.map(({ text, amount }) => ({ text, amount: amountOf(amount) })),
      dueNow: amountOf(dueNow),
      next: next && { amount: amountOf(next.amount), date: next.date },
      tax,
      losses,
      over,
    },
  };
}

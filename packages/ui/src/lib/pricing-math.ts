import {
  fromMinor,
  type MoneyAmount,
  multiplyMoney,
  percentOff,
  sumMoney,
  toMinor,
} from "./money.js";

/**
 * The plans of a price page and the sums behind them. All of it is plain data and pure functions, so
 * that a server can work out the same figures as the page. Sums are exact decimal text such as
 * "19.99", which formatMoney writes for people.
 */

export type PlanPeriod = "month" | "year" | "once";

export interface PlanPrices {
  /** What one month costs, charged each month. */
  month?: MoneyAmount | undefined;
  /** What is charged for the whole year at once, not a twelfth of it. */
  year?: MoneyAmount | undefined;
  /** What is paid a single time. */
  once?: MoneyAmount | undefined;
}

export interface PlanFeature {
  text: string;
  /** Default `true`. With `false` the plan's list says that it is missing. */
  included?: boolean | undefined;
  /** A few words more, such as "from March". */
  note?: string | undefined;
  /** How much of it, such as "10 GB". */
  value?: string | undefined;
}

interface PlanBase {
  id: string;
  name: string;
  description: string;
  /** An ISO 4217 code such as "EUR". */
  currency: string;
  /**
   * What the price is for, such as "person": it is then multiplied by the quantity. Without it, the
   * price is for the plan as a whole, however many people use it.
   */
  unit?: string | undefined;
  /** The highest quantity the plan can be had for. The sums don't stop at it. */
  limit?: number | undefined;
  features: readonly PlanFeature[];
  /** `href` is text and no function, so that a plan can go from a server to a client component. */
  action: { label: string; href: string };
  recommended?: boolean | undefined;
}

/** A plan has `prices`, or in their place the word "free" or "custom" as its `price`. */
export type Plan = PlanBase &
  ({ prices: PlanPrices; price?: undefined } | { price: "custom" | "free"; prices?: undefined });

export interface PriceForOptions {
  /** How many of the plan's `unit`. Default 1. */
  quantity?: number | undefined;
}

export interface PeriodPrice {
  /** What is charged for the period. */
  total: string;
  /** The total by the month, rounded up to the next cent. `null` for what is paid once. */
  perMonth: string | null;
  /** Twelve times `perMonth` is then a little more than the total. */
  perMonthIsRounded: boolean;
}

export interface Saving {
  /** What a year costs less than twelve single months. */
  amount: string;
  /** The same in per cent, rounded down. `null` when it is less than 1%. */
  percent: number | null;
}

export interface Tier {
  /** The last unit the tier holds: with 100, the next tier begins at 101. `null` for the last tier. */
  upTo: number | null;
  /** May be less than a cent, such as "0.0042". */
  unitAmount: MoneyAmount;
  /** Charged once as soon as the tier is used. */
  flatAmount?: MoneyAmount | undefined;
}

export interface TierLine extends Tier {
  /** The first unit the tier holds. */
  from: number;
  /** How many units are charged at this tier. */
  quantity: number;
  /** The units and the flat amount together, rounded once. */
  total: string;
}

export interface TierCost {
  /** Exactly the sum of the lines. */
  total: string;
  /** Only tiers that something is charged at. */
  lines: TierLine[];
}

/** People empty the field, or type a minus, on the way to a number. */
const wholeQuantity = (quantity: number) =>
  Number.isFinite(quantity) ? Math.max(0, Math.round(quantity)) : 0;

/**
 * What a plan costs for a period, or `null` when it has no price for it, as a "custom" plan never
 * has. A free plan costs "0.00".
 */
export function priceFor(
  plan: Plan,
  period: PlanPeriod,
  { quantity = 1 }: PriceForOptions = {},
): PeriodPrice | null {
  const amount = plan.price === "free" ? 0 : plan.prices?.[period];
  if (amount === undefined) return null;

  const { currency } = plan;
  const total = multiplyMoney(amount, plan.unit ? wholeQuantity(quantity) : 1, currency);
  if (period === "once") return { total, perMonth: null, perMonthIsRounded: false };
  if (period === "month") return { total, perMonth: total, perMonthIsRounded: false };

  const cents = toMinor(total, currency);
  const rest = cents % 12;
  // Up, since twelve times a price that was rounded down is less than what is charged.
  const perMonth = fromMinor((cents - rest) / 12 + (rest > 0 ? 1 : 0), currency);
  return { total, perMonth, perMonthIsRounded: rest !== 0 };
}

/**
 * What a year saves against twelve single months, for one unit. `null` when it saves nothing or the
 * plan doesn't have both prices.
 */
export function savingFor(plan: Plan): Saving | null {
  const month = priceFor(plan, "month")?.total;
  const year = priceFor(plan, "year")?.total;
  if (month === undefined || year === undefined) return null;

  const twelve = multiplyMoney(month, 12, plan.currency);
  const amount = sumMoney([twelve, multiplyMoney(year, -1, plan.currency)], plan.currency);
  if (toMinor(amount, plan.currency) <= 0) return null;
  return { amount, percent: percentOff(year, twelve) };
}

/** The tiers from the lowest up, each with its first unit. It throws for a list with a hole in it. */
function inOrder(tiers: readonly Tier[]): (Tier & { from: number })[] {
  const sorted = [...tiers].sort(
    (a, b) => (a.upTo ?? Number.POSITIVE_INFINITY) - (b.upTo ?? Number.POSITIVE_INFINITY) || 0,
  );
  let from = 1;
  const ordered = sorted.map((tier) => {
    const { upTo } = tier;
    if (upTo !== null && !(Number.isSafeInteger(upTo) && upTo > 0)) {
      throw new RangeError(`A tier's upTo is a whole number from 1 up, or null, not ${upTo}.`);
    }
    // After the last tier `from` is Infinity, so a second one with null ends here too.
    if ((upTo ?? Number.MAX_VALUE) < from) {
      throw new RangeError(`Two tiers have upTo ${upTo}. Each needs an end of its own.`);
    }
    const start = from;
    from = upTo === null ? Number.POSITIVE_INFINITY : upTo + 1;
    return { ...tier, from: start };
  });
  if (from !== Number.POSITIVE_INFINITY) {
    throw new RangeError(`The last tier is missing: the one from ${from} up, with upTo null.`);
  }
  return ordered;
}

function charge(tier: Tier & { from: number }, quantity: number, currency: string): TierLine {
  // All the digits that money takes, so that only the sum is rounded.
  const units = multiplyMoney(tier.unitAmount, quantity, currency, 20);
  return { ...tier, quantity, total: sumMoney([units, tier.flatAmount ?? 0], currency) };
}

const costOf = (lines: TierLine[], currency: string): TierCost => ({
  total: sumMoney(
    lines.map((line) => line.total),
    currency,
  ),
  lines,
});

/**
 * Graduated prices: each unit is charged at the tier it falls into, so that the first 100 keep their
 * price when there are 101. The tiers may be in any order.
 */
export function tieredCost(quantity: number, tiers: readonly Tier[], currency: string): TierCost {
  const units = wholeQuantity(quantity);
  const lines = inOrder(tiers)
    .filter(({ from }) => from <= units)
    .map((tier) => charge(tier, Math.min(units, tier.upTo ?? units) - tier.from + 1, currency));
  return costOf(lines, currency);
}

/**
 * Volume prices: all units are charged at the tier that the quantity reaches. More units can then
 * cost less in all. The tiers may be in any order.
 */
export function volumeCost(quantity: number, tiers: readonly Tier[], currency: string): TierCost {
  const units = wholeQuantity(quantity);
  const reached = inOrder(tiers)
    .filter(({ from }) => from <= units)
    .at(-1);
  return costOf(reached ? [charge(reached, units, currency)] : [], currency);
}

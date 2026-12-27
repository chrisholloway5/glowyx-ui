"use client";

import { cn } from "cn";
import { Check, Minus } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useMoney } from "../../hooks/use-money.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { buttonVariants } from "../../lib/button-variants.js";
import {
  type Plan,
  type PlanFeature,
  type PlanPeriod,
  priceFor,
  savingFor,
} from "../../lib/pricing-math.js";
import type { ButtonOwnProps } from "./button.js";
import { Price } from "./price.js";
import {
  SegmentedControl,
  SegmentedControlItem,
  type SegmentedControlProps,
} from "./segmented-control.js";

/** How often people pay. */
export type BillingPeriod = "month" | "year";

interface Billing {
  period: BillingPeriod;
  setPeriod: (period: BillingPeriod) => void;
  /** What those who share the period would say of a change, for a provider without words of its own. */
  words: { current: BillingPeriodProviderOwnProps["changeLabel"] };
}

const BillingContext = createContext<Billing | null>(null);

export interface BillingPeriodProviderOwnProps {
  /** The period, when you hold it yourself. */
  value?: BillingPeriod | undefined;
  /**
   * The period to begin with. The server draws its prices. Default: that of a provider around this one,
   * or else `"month"`.
   */
  defaultValue?: BillingPeriod | undefined;
  onValueChange?: ((period: BillingPeriod) => void) | undefined;
  /**
   * What a screen reader hears once the prices have changed, for the whole section. Default: the words
   * of a provider inside that shares the period, or else "Prices for yearly billing shown".
   */
  changeLabel?: ((period: BillingPeriod) => string) | undefined;
}

export type BillingPeriodProviderProps = BillingPeriodProviderOwnProps &
  Omit<PartProps<"div">, keyof BillingPeriodProviderOwnProps>;

const defaultChangeLabel = (period: BillingPeriod) =>
  period === "year" ? "Prices for yearly billing shown" : "Prices for monthly billing shown";

/**
 * Holds the period for every switch, price and button inside. It is an element of its own, so that
 * what it says to screen readers has a place in the page: `render` makes it the section itself.
 *
 * One around several sections holds the period for all of them, and speaks for all of them. A provider
 * inside it that has a `value` or a `defaultValue` keeps its own.
 */
export const BillingPeriodProvider = forwardRef<HTMLDivElement, BillingPeriodProviderProps>(
  function BillingPeriodProvider(
    { value, defaultValue, onValueChange, changeLabel, children, ...props },
    ref,
  ) {
    const around = useContext(BillingContext);
    const shared = value === undefined && defaultValue === undefined ? around : null;
    const [period, setPeriod] = useControllableState<BillingPeriod>({
      value: shared ? shared.period : value,
      defaultValue: defaultValue ?? "month",
      onValueChange: (next) => {
        shared?.setPeriod(next);
        onValueChange?.(next);
      },
    });
    const { announce, region } = useAnnounce();
    const last = useRef(period);
    const ownWords = useRef<BillingPeriodProviderOwnProps["changeLabel"]>(undefined);
    const words = shared ? shared.words : ownWords;

    // After the change and not in the event: an owner may refuse it, or make it without a switch.
    useEffect(() => {
      if (shared) {
        // Before the one around speaks: the effects inside run first.
        if (changeLabel) words.current = changeLabel;
        return;
      }
      if (last.current === period) return;
      last.current = period;
      announce((changeLabel ?? words.current ?? defaultChangeLabel)(period));
    }, [period, announce, changeLabel, shared, words]);

    const billing = useMemo(() => ({ period, setPeriod, words }), [period, setPeriod, words]);
    const element = usePart(
      "div",
      "billing-period",
      "relative",
      {
        ...props,
        children: (
          <>
            {children}
            {!shared && region}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      { "data-period": period },
    );
    return <BillingContext.Provider value={billing}>{element}</BillingContext.Provider>;
  },
);

export interface BillingPeriodSwitchOwnProps {
  /** The plans it is for. The largest saving of a year among them is written beside the choices. */
  plans?: readonly Plan[] | undefined;
  /** The name of the group. Default "Billing period". */
  label?: string | undefined;
  /** Default "Monthly". */
  monthLabel?: string | undefined;
  /** Default "Yearly". */
  yearLabel?: string | undefined;
  /**
   * What a year saves. `upTo` is false when every plan saves as much. Default "Save up to 20%", or
   * "Save 20%".
   */
  savingLabel?: ((percent: string, upTo: boolean) => string) | undefined;
  /** The language the percent is written in. Default: the MoneyProvider's, then the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The height, as Button's. Default `"md"`. */
  size?: SegmentedControlProps["size"] | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
}

export type BillingPeriodSwitchProps = BillingPeriodSwitchOwnProps &
  Omit<PartProps<"div">, "children" | keyof BillingPeriodSwitchOwnProps>;

/** The choice between paying by the month and by the year. It stands in a BillingPeriodProvider. */
export const BillingPeriodSwitch = forwardRef<HTMLDivElement, BillingPeriodSwitchProps>(
  function BillingPeriodSwitch(
    {
      plans = [],
      label = "Billing period",
      monthLabel = "Monthly",
      yearLabel = "Yearly",
      savingLabel = (percent, upTo) => (upTo ? `Save up to ${percent}` : `Save ${percent}`),
      locale: givenLocale,
      size,
      disabled,
      ...props
    },
    ref,
  ) {
    const billing = useContext(BillingContext);
    if (!billing) {
      throw new Error("Glowyx UI: BillingPeriodSwitch must be inside a BillingPeriodProvider.");
    }
    const { locale } = useMoney({ locale: givenLocale });
    const savingId = useId();
    // Without a price by the month there is nothing to save, and no reason for the others' "up to".
    const savings = plans
      .filter((plan) => Number(priceFor(plan, "month")?.total ?? 0) > 0)
      .map((plan) => savingFor(plan)?.percent ?? 0);
    const most = Math.max(0, ...savings);
    const percent = new Intl.NumberFormat(locale, { style: "percent" }).format(most / 100);

    return usePart(
      "div",
      "billing-period-switch",
      "flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2",
      {
        ...props,
        children: (
          <>
            <SegmentedControl<BillingPeriod>
              aria-label={label}
              value={billing.period}
              onValueChange={(next) => billing.setPeriod(next)}
              size={size}
              disabled={disabled}
            >
              <SegmentedControlItem value="month">{monthLabel}</SegmentedControlItem>
              <SegmentedControlItem value="year" aria-describedby={most > 0 ? savingId : undefined}>
                {yearLabel}
              </SegmentedControlItem>
            </SegmentedControl>
            {most > 0 && (
              // Beside the control and not in it: at 320px both segments would grow too wide.
              <span
                id={savingId}
                data-slot="billing-period-saving"
                className="font-medium text-primary text-sm"
                suppressHydrationWarning
              >
                {savingLabel(
                  percent,
                  savings.some((saving) => saving !== most),
                )}
              </span>
            )}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export interface PlanPriceLabels {
  /** In place of the amount. Default "Free". */
  free: string;
  /** Under it. Default "Nothing to pay". */
  freeCharge: string;
  /** In place of the amount of a plan without a price. Default "Let's talk". */
  custom: string;
  /** Under it. Default "Price on request". */
  customCharge: string;
  /** Beside the amount: "per month", or "per person, per month". */
  perMonth: (unit: string | undefined) => string;
  /** Beside an amount that is paid once, for a plan with a unit: "per person". */
  perUnit: (unit: string) => string;
  /** Default "Billed monthly, cancel any time". Change it if your terms are others. */
  monthly: string;
  /** For a plan without a yearly price beside others. Default "Billed monthly only". */
  monthlyOnly: string;
  /** With all that is charged: "Billed $288 once a year", or "Billed $288 per person once a year". */
  yearly: (price: string, unit: string | undefined) => string;
  /** The same for a plan without a monthly price. Default "Billed $288 once a year only". */
  yearlyOnly: (price: string, unit: string | undefined) => string;
  /** Default "Paid once". */
  once: string;
}

const yearly = (price: string, unit: string | undefined) =>
  unit ? `Billed ${price} per ${unit} once a year` : `Billed ${price} once a year`;

const defaultPriceLabels: PlanPriceLabels = {
  free: "Free",
  freeCharge: "Nothing to pay",
  custom: "Let's talk",
  customCharge: "Price on request",
  perMonth: (unit) => (unit ? `per ${unit}, per month` : "per month"),
  perUnit: (unit) => `per ${unit}`,
  monthly: "Billed monthly, cancel any time",
  monthlyOnly: "Billed monthly only",
  yearly,
  yearlyOnly: (price, unit) => `${yearly(price, unit)} only`,
  once: "Paid once",
};

/** The period whose price a plan shows: the chosen one if it has it, or else the first that it has. */
function shownPeriod(plan: Plan, chosen: BillingPeriod | undefined): PlanPeriod | null {
  if (!plan.prices) return null;
  const order: PlanPeriod[] = [chosen ?? "month", "month", "year", "once"];
  return order.find((period) => plan.prices?.[period] !== undefined) ?? null;
}

export interface PlanPriceOwnProps {
  plan: Plan;
  /** The amount at 28 or 40px. Default `"md"`. */
  size?: "md" | "lg" | undefined;
  /** The language the price is written in. Default: the MoneyProvider's, then the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Writes "$24" for 24.00, and still "$24.50". Default `true`. */
  trimZeros?: boolean | undefined;
  /** The words around the price, for another language or other terms. */
  labels?: Partial<PlanPriceLabels> | undefined;
}

export type PlanPriceProps = PlanPriceOwnProps & Omit<PartProps<"div">, "children">;

const amountSizes = {
  md: "min-h-9 text-[1.75rem] leading-9",
  // Less in a narrow place with very large text, where the amount can't break.
  lg: "min-h-11 text-[min(2.5rem,14cqi)] leading-11",
};

/**
 * What a plan costs by the month, and directly under it what is charged and when. Without a
 * BillingPeriodProvider it shows the monthly price, or the one the plan has.
 */
export const PlanPrice = forwardRef<HTMLDivElement, PlanPriceProps>(function PlanPrice(
  { plan, size = "md", locale, trimZeros = true, labels, ...props },
  ref,
) {
  const billing = useContext(BillingContext);
  const { currency, prices, unit } = plan;
  const money = useMoney({ currency, locale, trimZeros }, "PlanPrice");
  const words = { ...defaultPriceLabels, ...labels };

  const period = shownPeriod(plan, billing?.period);
  const price = period && priceFor(plan, period);
  const isFree = plan.price === "free" || (price !== null && Number(price.total) === 0);

  let beside = "";
  let charge = words.customCharge;
  if (isFree) {
    charge = words.freeCharge;
  } else if (price && period === "once") {
    beside = unit ? words.perUnit(unit) : "";
    charge = words.once;
  } else if (price) {
    beside = words.perMonth(unit);
    if (period === "month") {
      // Only beside a choice does it matter that there is none.
      charge = billing && prices?.year === undefined ? words.monthlyOnly : words.monthly;
    } else {
      const write = billing && prices?.month === undefined ? words.yearlyOnly : words.yearly;
      charge = write(money.format(price.total), unit);
    }
  }

  return usePart(
    "div",
    "plan-price",
    "min-w-0",
    {
      ...props,
      children: (
        <>
          <p
            data-slot="plan-price-line"
            className={cn(
              "flex min-w-0 flex-wrap items-end gap-x-2 font-semibold",
              amountSizes[size],
            )}
          >
            {isFree || price ? (
              <Price
                value={isFree ? 0 : (price?.perMonth ?? price?.total)}
                free={words.free}
                currency={currency}
                locale={locale}
                trimZeros={trimZeros}
                className="text-[length:inherit] leading-[inherit]"
              />
            ) : (
              <span data-slot="plan-price-custom">{words.custom}</span>
            )}
            {beside && (
              <>
                {" "}
                {/* It breaks beside the amount, so that a longer price doesn't push the page down. */}
                <span
                  data-slot="plan-price-period"
                  className="min-w-min shrink grow basis-18 pb-1.5 font-normal text-muted-foreground text-sm leading-4"
                >
                  {beside}
                </span>
              </>
            )}
          </p>
          {/* Room for two lines, whatever it says: the cards stay level, and still at a change. */}
          <p
            data-slot="plan-price-charge"
            className="mt-1 min-h-10 text-foreground text-sm"
            suppressHydrationWarning
          >
            {charge}
          </p>
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-size": size, "data-period": period ?? undefined },
  );
});

export interface PlanFeaturesOwnProps {
  features: readonly PlanFeature[];
  /** A line above the list, which names it: "Everything in Starter, and". */
  heading?: ReactNode | undefined;
  /** At most so many columns. Two become one where there is no room. Default `1`. */
  columns?: 1 | 2 | undefined;
  /** What a screen reader hears before a feature that is missing. Default "Not included:". */
  excludedLabel?: string | undefined;
}

export type PlanFeaturesProps = PlanFeaturesOwnProps & Omit<PartProps<"div">, "children">;

/** What is in a plan, and what isn't. Without features it draws nothing. */
export const PlanFeatures = forwardRef<HTMLDivElement, PlanFeaturesProps>(function PlanFeatures(
  { features, heading, columns = 1, excludedLabel = "Not included:", ...props },
  ref,
) {
  const headingId = useId();
  const element = usePart(
    "div",
    "plan-features",
    "min-w-0 text-sm",
    {
      ...props,
      children: (
        <>
          {heading && (
            <p id={headingId} data-slot="plan-features-heading" className="mb-3 font-medium">
              {heading}
            </p>
          )}
          <ul
            // biome-ignore lint/a11y/noRedundantRoles: Safari takes the role from a list without bullets.
            role="list"
            aria-labelledby={heading ? headingId : undefined}
            data-slot="plan-features-list"
            className={cn(
              "m-0 grid list-none gap-x-8 gap-y-2.5 p-0",
              columns === 2 && "grid-cols-[repeat(auto-fit,minmax(min(100%,max(14rem,40%)),1fr))]",
            )}
          >
            {features.map(({ text, included = true, value, note }, index) => {
              const Mark = included ? Check : Minus;
              return (
                <li
                  // biome-ignore lint/suspicious/noArrayIndexKey: two features may have the same text.
                  key={index}
                  data-slot="plan-feature"
                  data-included={included}
                  className={cn(
                    "relative flex min-w-0 items-start gap-2.5",
                    !included && "text-muted-foreground",
                  )}
                >
                  <Mark
                    aria-hidden="true"
                    data-slot="plan-feature-mark"
                    className={cn("mt-0.5 size-4 shrink-0", included && "text-primary")}
                  />
                  <span data-slot="plan-feature-text" className="wrap-anywhere min-w-0">
                    {!included && (
                      <span data-slot="plan-feature-excluded" className="sr-only">
                        {excludedLabel}{" "}
                      </span>
                    )}
                    {text}
                    {value && (
                      <>
                        {" "}
                        <span data-slot="plan-feature-value" className="font-medium tabular-nums">
                          {value}
                        </span>
                      </>
                    )}
                    {note && (
                      <>
                        {" "}
                        <span data-slot="plan-feature-note" className="text-muted-foreground">
                          {note}
                        </span>
                      </>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
  return features.length > 0 ? element : null;
});

/**
 * The address with `query` in it. The rest stays letter for letter, where URLSearchParams would
 * write it anew: a signature in it might no longer hold.
 */
function withQuery(href: string, query: Record<string, string>): string {
  // A mail address or a place on this page has no checkout behind it.
  if (/^\s*(#|(?!https?:)[a-z][a-z\d+.-]*:)/i.test(href)) return href;
  const [, path = "", search = "", hash = ""] =
    /^([^?#]*)(?:\?([^#]*))?(#[\s\S]*)?$/.exec(href) ?? [];
  const kept = search
    .split("&")
    .filter((pair) => pair && !Object.hasOwn(query, pair.split("=")[0] ?? ""));
  const added = Object.entries(query).map(([name, value]) => `${name}=${value}`);
  const all = [...kept, ...added].join("&");
  return `${path}${all && `?${all}`}${hash}`;
}

export interface PlanActionOwnProps {
  plan: Plan;
  /** How many of the plan's unit. It goes into the address as `quantity`. */
  quantity?: number | undefined;
  /** Default: `"default"` for the recommended plan, `"outline"` for the others. */
  variant?: ButtonOwnProps["variant"] | undefined;
  /** The height. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /**
   * The name of the link where `label`, which people see, doesn't hold the plan's. Begin it with the
   * label, for those who speak to their computer. Default "Choose Studio".
   */
  nameLabel?: ((label: string, plan: string) => string) | undefined;
}

export type PlanActionProps = PlanActionOwnProps & Omit<PartProps<"a">, "children" | "href">;

/**
 * The link that goes on with a plan. It adds the period shown and the quantity to the address, as
 * `period=year&quantity=5`, but nothing to a mail address or a place on the same page.
 */
export const PlanAction = forwardRef<HTMLAnchorElement, PlanActionProps>(function PlanAction(
  {
    plan,
    quantity,
    variant = plan.recommended ? "default" : "outline",
    size = "md",
    nameLabel = (label, name) => `${label} ${name}`,
    ...props
  },
  ref,
) {
  const period = shownPeriod(plan, useContext(BillingContext)?.period);
  const { label, href } = plan.action;
  const query: Record<string, string> = {};
  if (period) query.period = period;
  // The field it comes from may be empty for a moment.
  if (quantity !== undefined && Number.isFinite(quantity)) {
    query.quantity = String(Math.max(0, Math.round(quantity)));
  }
  const isNamed = ` ${label} `.includes(` ${plan.name} `);
  return usePart(
    "a",
    "plan-action",
    cn(
      buttonVariants({ variant, size }),
      // A long label breaks, as the card can't grow with it.
      "wrap-anywhere h-auto w-full min-w-0 whitespace-normal text-center",
      {
        sm: "min-h-(--glowyx-control-sm,--spacing(8)) py-1",
        md: "min-h-(--glowyx-control-md,--spacing(10)) py-2",
        lg: "min-h-(--glowyx-control-lg,--spacing(11)) py-2",
      }[size],
    ),
    { ...props, children: label },
    ref as ForwardedRef<HTMLElement>,
    {
      href: withQuery(href, query),
      "aria-label": isNamed ? undefined : nameLabel(label, plan.name),
      "data-variant": variant,
      "data-size": size,
    },
  );
});

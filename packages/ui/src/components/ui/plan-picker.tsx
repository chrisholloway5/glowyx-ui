"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { MinusIcon } from "lucide-react";
import {
  type CSSProperties,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type UseMoneyReturn, useMoney } from "../../hooks/use-money.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { choiceClasses } from "../../lib/choice-styles.js";
import { formatDate } from "../../lib/date-format.js";
import { isPlainDate, type PlainDate } from "../../lib/date-utils.js";
import { compareDecimals } from "../../lib/decimal-text.js";
import { type MoneyAmount, multiplyMoney } from "../../lib/money.js";
import { type Plan, type PlanFeature, type PlanPeriod, priceFor } from "../../lib/pricing-math.js";
import { type InstantLike, toWallTime } from "../../lib/time-zone.js";
import { Badge } from "./badge.js";
import { Button } from "./button.js";
import { ChoiceCardDescription, RadioCard } from "./choice-card.js";
import { FormValue } from "./form-value.js";
import { InlineMessage } from "./inline-message.js";
import {
  type BillingPeriod,
  BillingPeriodProvider,
  BillingPeriodSwitch,
  PlanAction,
  PlanPrice,
  type PlanPriceLabels,
} from "./plan-parts.js";
import { RadioGroup } from "./radio-group.js";
import { Skeleton } from "./skeleton.js";

type Size = "sm" | "md";

/** A plan: its names, its prices by period, its features and a link, as the pricing sections take it. */
export type PlanPickerOption = Plan;

/** The words that the picker writes itself. */
export interface PlanPickerLabels {
  /** The name of the group. Default "Plan". */
  name: string;
  /** The name of the switch. Default "Billing period". */
  period: string;
  /** Default "Monthly". */
  monthly: string;
  /** Default "Yearly". */
  yearly: string;
  /**
   * Beside the switch, what a year saves. `upTo` is false when every plan saves as much. Default
   * "Save up to 20%", or "Save 20%".
   */
  saving: (percent: string, upTo: boolean) => string;
  /**
   * What is said to a screen reader when the switch changes the prices. Default "Prices for yearly
   * billing shown", or what a BillingPeriodProvider around the picker says.
   */
  shown: (period: BillingPeriod) => string;
  /** Beside the plan that the person has: "Your plan now", or "Your plan, monthly" in the other period. */
  current: (otherPeriod: PlanPeriod | null) => string;
  /** Beside the plan that you recommend. Default "Recommended". */
  recommended: string;
  /** Above a price that is made of several: "5 × €24 per person, each month". */
  quantity: (sum: { quantity: string; price: string; unit: string; period: PlanPeriod }) => string;
  /** Why a plan can't be had that holds less than you need. Default "Holds 5, and you need 12." */
  tooSmall: (limit: string, quantity: string) => string;
  /** The title of PlanPickerChange. Default "Studio, billed yearly", or "Starter" for a free plan. */
  change: (plan: string, period: PlanPeriod | null) => string;
  /** What PlanPickerChange says while nothing changes. Default "This is your plan now." */
  unchanged: string;
  /** Default "Starts on 1 March 2027", or "Starts at once" for `null`. */
  starts: (date: string | null) => string;
  /** Default "Credit from your plan". */
  credit: string;
  /** Default "Due now". */
  dueNow: string;
  /** Default "Next payment". */
  next: string;
  /** Default "€288.00 on 26 December 2027". */
  nextPayment: (amount: string, date: string) => string;
  /** Above the features that go. Default "What you lose". */
  losses: string;
  /** While the first figures are on their way. Default "Working out what it costs". */
  loading: string;
  /** Default "What it costs couldn't be worked out." */
  failed: string;
  /** Read before what went wrong, where others see the icon. Default "Error:". */
  error: string;
  /** Default "Try again". */
  retry: string;
}

const each: Record<PlanPeriod, string> = { month: ", each month", year: ", each year", once: "" };

const paid: Record<PlanPeriod, string> = {
  month: "billed monthly",
  year: "billed yearly",
  once: "paid once",
};

/** Short, or the chip would need a line of its own and the cards would grow with the period. */
const yours: Record<PlanPeriod, string> = {
  month: "Your plan, monthly",
  year: "Your plan, yearly",
  once: "Your plan, paid once",
};

const english: PlanPickerLabels = {
  name: "Plan",
  period: "Billing period",
  monthly: "Monthly",
  yearly: "Yearly",
  saving: (percent, upTo) => (upTo ? `Save up to ${percent}` : `Save ${percent}`),
  shown: (period) => `Prices for ${period === "year" ? "yearly" : "monthly"} billing shown`,
  current: (otherPeriod) => (otherPeriod === null ? "Your plan now" : yours[otherPeriod]),
  recommended: "Recommended",
  quantity: ({ quantity, price, unit, period }) =>
    `${quantity} × ${price} per ${unit}${each[period]}`,
  tooSmall: (limit, quantity) => `Holds ${limit}, and you need ${quantity}.`,
  change: (plan, period) => (period === null ? plan : `${plan}, ${paid[period]}`),
  unchanged: "This is your plan now.",
  starts: (date) => (date === null ? "Starts at once" : `Starts on ${date}`),
  credit: "Credit from your plan",
  dueNow: "Due now",
  next: "Next payment",
  nextPayment: (amount, date) => `${amount} on ${date}`,
  losses: "What you lose",
  loading: "Working out what it costs",
  failed: "What it costs couldn't be worked out.",
  error: "Error:",
  retry: "Try again",
};

/** The plan that a person has now. */
export interface PlanPickerCurrent {
  /** Its id. */
  plan: string;
  /** How often it is paid. Without it, any period of the plan counts as the present one. */
  period?: PlanPeriod | undefined;
  /** How many they have, where another number is a change too. */
  quantity?: number | undefined;
}

interface Picker {
  plans: readonly Plan[];
  /** The plan that is chosen. */
  chosen: Plan | undefined;
  period: BillingPeriod;
  quantity: number;
  current: PlanPickerCurrent | undefined;
  recommended: { plan: string; reason: ReactNode } | undefined;
  disabledPlans: Readonly<Record<string, ReactNode>>;
  layout: "cards" | "rows";
  size: Size;
  /** There is one plan, and nothing to choose. */
  isOnly: boolean;
  locale: Intl.LocalesArgument | undefined;
  money: UseMoneyReturn;
  words: PlanPickerLabels;
  priceLabels: Partial<PlanPriceLabels>;
  announce: (message: string) => void;
}

const PickerContext = createContext<Picker | null>(null);

function usePicker(part: string): Picker {
  const picker = useContext(PickerContext);
  if (!picker) throw new Error(`Glowyx UI: ${part} must stand inside a PlanPicker.`);
  return picker;
}

const isThere = (node: ReactNode) => node != null && typeof node !== "boolean" && node !== "";

/** The period that a plan is paid by: the one that is switched on, or else the first that it has. */
function periodOf(plan: Plan, chosen: BillingPeriod): PlanPeriod {
  const order: PlanPeriod[] = [chosen, "month", "year", "once"];
  return order.find((period) => plan.prices?.[period] !== undefined) ?? chosen;
}

/** The plan with what all of its units cost together. */
function together(plan: Plan, quantity: number): Plan {
  if (!plan.unit || !plan.prices) return plan;
  const { month, year, once } = plan.prices;
  const all = (amount: MoneyAmount | undefined) =>
    amount === undefined ? undefined : multiplyMoney(amount, quantity, plan.currency);
  return {
    ...plan,
    unit: undefined,
    prices: { month: all(month), year: all(year), once: all(once) },
  };
}

const isTooSmall = (plan: Plan, quantity: number) =>
  plan.limit !== undefined && plan.limit < quantity;

/** What is paid each month. `null` for what has no such price. */
const perMonth = (plan: Plan, period: PlanPeriod, quantity: number) =>
  priceFor(plan, period, { quantity })?.perMonth ?? null;

/** Beside the radio button, and below it where a card has no room for both, such as with large text on a phone. */
const columnClasses = "col-start-3 col-end-6 @max-[12rem]/plan-picker:col-start-1";
/** Its words take a second line where a card is narrow, or with large text. */
const badgeClasses = "h-auto max-w-full whitespace-normal wrap-break-word";
const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

/** How the cards stand once there is room for them. Below that they are rows in one frame. */
const columns: Record<number, string> = {
  1: "",
  2: "@min-[40rem]/plan-picker:grid-cols-2",
  3: "@min-[40rem]/plan-picker:grid-cols-3",
  4: "@min-[40rem]/plan-picker:grid-cols-2 @min-[60rem]/plan-picker:grid-cols-4",
};

export interface PlanPickerOwnProps {
  /** The plans, as pricing-math has them: the smallest first. */
  plans: readonly PlanPickerOption[];
  /** The id of the plan that is chosen, `null` for none. */
  value?: string | null | undefined;
  /** The plan at the start. Default: the one that the person has. */
  defaultValue?: string | null | undefined;
  /** Runs with the id of the plan that somebody chooses. Nothing is charged by it. */
  onValueChange?: ((plan: string) => void) | undefined;
  /** How often people pay, when you control it. */
  period?: BillingPeriod | undefined;
  /** How often people pay at first. Default: as the person does now, or `"month"`. */
  defaultPeriod?: BillingPeriod | undefined;
  /** Runs when somebody switches the period. */
  onPeriodChange?: ((period: BillingPeriod) => void) | undefined;
  /** How many of a plan's `unit` it is for, such as people. Default `1`. */
  quantity?: number | undefined;
  /** The plan that the person has now. It is marked, and can be chosen in the other period. */
  current?: PlanPickerCurrent | undefined;
  /** The plan that you recommend to this person, and why. It is never chosen for them. */
  recommended?: { plan: string; reason: ReactNode } | undefined;
  /**
   * The plans that can't be had now, by their ids, each with its reason. One whose `limit` is below the
   * quantity is among them by itself, and isn't chosen any more until the quantity fits again.
   */
  disabledPlans?: Readonly<Record<string, ReactNode>> | undefined;
  /**
   * Cards beside each other, or rows in one frame. Cards become rows in less than 640px. Default: cards for
   * up to four plans.
   */
  layout?: "cards" | "rows" | undefined;
  /** The room inside and the text. Default `"md"`. */
  size?: Size | undefined;
  /** Sends the id of the plan with a form. */
  name?: string | undefined;
  /** Sends the period of the chosen plan with a form: `month`, `year` or `once`. */
  periodName?: string | undefined;
  /** A plan has to be chosen before a form can be sent. Default `false`. */
  required?: boolean | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** Draws a plan in your own way: a PlanPickerPlan with more in it. */
  renderPlan?: ((plan: PlanPickerOption) => ReactNode) | undefined;
  /** The language of prices and dates. Default: that of the providers around it, or the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<PlanPickerLabels> | undefined;
  /** The words around the prices, for another language or other terms: those of PlanPrice. */
  priceLabels?: Partial<PlanPriceLabels> | undefined;
  /** What stands below the plans: a PlanPickerChange, a button. */
  children?: ReactNode | undefined;
}

export type PlanPickerProps = PlanPickerOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof PlanPickerOwnProps>;

/** Chooses a subscription, or another one, inside an app. It charges nobody: it reports the choice. */
export const PlanPicker = forwardRef<HTMLDivElement, PlanPickerProps>(function PlanPicker(
  {
    plans,
    value: givenValue,
    defaultValue,
    onValueChange,
    period: givenPeriod,
    defaultPeriod,
    onPeriodChange,
    quantity: givenQuantity = 1,
    current,
    recommended,
    disabledPlans = {},
    layout = plans.length > 4 ? "rows" : "cards",
    size = "md",
    name,
    periodName,
    required,
    disabled = false,
    renderPlan = (plan) => <PlanPickerPlan plan={plan} />,
    locale,
    labels,
    priceLabels = {},
    className,
    children,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    ...props
  },
  forwardedRef,
) {
  const words = { ...english, ...labels };
  // The field it comes from may be empty for a moment.
  const quantity = Number.isFinite(givenQuantity) ? Math.max(0, Math.round(givenQuantity)) : 0;
  const money = useMoney({ locale, trimZeros: false }, "PlanPicker");
  const { key, ref } = useFormReset(forwardedRef);
  const rootRef = useRef<HTMLDivElement>(null);
  const mergedRef = useMergedRefs(rootRef, ref);
  const [value, setValue] = useResetValue(key, givenValue, defaultValue ?? current?.plan ?? null);
  const [period, setPeriod] = useResetValue<BillingPeriod>(
    key,
    givenPeriod,
    defaultPeriod ?? (current?.period === "year" ? "year" : "month"),
  );
  const { announce, region } = useAnnounce();

  const has = (each: BillingPeriod) => plans.some((plan) => plan.prices?.[each] !== undefined);
  const isSwitched = has("month") && has("year");
  const isOnly = plans.length === 1;
  const wanted = plans.find(({ id }) => id === (isOnly ? plans[0]?.id : value));
  // What is marked is what a form sends. A plan that has become too small is neither, until it is large enough again.
  const chosen = wanted && !isTooSmall(wanted, quantity) ? wanted : undefined;
  const sent = chosen && !Object.hasOwn(disabledPlans, chosen.id) ? chosen : undefined;
  const names = ariaLabelledBy
    ? { "aria-labelledby": ariaLabelledBy }
    : { "aria-label": ariaLabel ?? words.name };
  const list = cn(
    "grid w-full grid-cols-1 gap-0",
    layout === "cards" && [
      "@min-[40rem]/plan-picker:gap-3",
      columns[plans.length] ?? "@min-[40rem]/plan-picker:grid-cols-3",
    ],
  );
  const cards = plans.map((plan) => <Fragment key={plan.id}>{renderPlan(plan)}</Fragment>);

  const root = {
    ...props,
    ref: mergedRef,
    "data-slot": "plan-picker",
    "data-layout": layout,
    "data-size": size,
    className: cn(
      "@container/plan-picker relative flex w-full min-w-0 flex-col gap-4 text-foreground [contain-intrinsic-inline-size:min(16rem,75vw)]",
      className,
    ),
  };
  const content = (
    <>
      {isSwitched && (
        // A Field around the picker is about the plan. The switch keeps its own name and sends nothing.
        <BaseField.Root render={contentsOnly}>
          <BillingPeriodSwitch
            plans={plans}
            size={size}
            disabled={disabled}
            label={words.period}
            monthLabel={words.monthly}
            yearLabel={words.yearly}
            savingLabel={words.saving}
            locale={locale}
          />
        </BaseField.Root>
      )}
      {isOnly ? (
        <FormValue value={sent?.id ?? null} name={name} disabled={disabled} focusRef={rootRef}>
          {(field) => (
            // biome-ignore lint/a11y/useSemanticElements: a fieldset has a look and a least width of its own
            <div
              role="group"
              {...names}
              aria-describedby={
                [ariaDescribedBy, field["aria-describedby"]].filter(Boolean).join(" ") || undefined
              }
              data-slot="plan-picker-list"
              className={list}
            >
              <BaseField.Root render={contentsOnly}>{cards}</BaseField.Root>
            </div>
          )}
        </FormValue>
      ) : (
        <RadioGroup<string | null>
          // The label of a Field goes before the name, but not before undefined.
          {...names}
          {...(ariaDescribedBy && { "aria-describedby": ariaDescribedBy })}
          data-slot="plan-picker-list"
          name={name}
          required={required}
          disabled={disabled}
          value={chosen?.id ?? null}
          onValueChange={(next) => {
            if (next === null) return;
            setValue(next);
            onValueChange?.(next);
          }}
          className={list}
        >
          {cards}
        </RadioGroup>
      )}
      {periodName && sent && !disabled && (
        <input
          type="hidden"
          name={periodName}
          value={periodOf(sent, period)}
          data-slot="plan-picker-period"
        />
      )}
      {children}
      {region}
    </>
  );
  return (
    <PickerContext.Provider
      value={{
        plans,
        chosen,
        period,
        quantity,
        current,
        recommended,
        disabledPlans,
        layout,
        size,
        isOnly,
        locale,
        money,
        words,
        priceLabels,
        announce,
      }}
    >
      {isSwitched ? (
        <BillingPeriodProvider
          {...root}
          value={period}
          changeLabel={words.shown}
          onValueChange={(next) => {
            setPeriod(next);
            onPeriodChange?.(next);
          }}
        >
          {content}
        </BillingPeriodProvider>
      ) : (
        // Without a choice of periods the prices don't say "monthly only".
        <div {...root}>{content}</div>
      )}
    </PickerContext.Provider>
  );
});

/** One frame out of several rows, with one line between them. The chosen one's border lies on top. */
const joined = {
  rows: "[[data-slot=choice-card]+&]:-mt-px [[data-slot=choice-card]+&]:rounded-t-none [&:has(+[data-slot=choice-card])]:rounded-b-none has-[>[data-checked]]:z-1 after:hidden",
  cards:
    "@max-[40rem]/plan-picker:[[data-slot=choice-card]+&]:-mt-px @max-[40rem]/plan-picker:[[data-slot=choice-card]+&]:rounded-t-none @max-[40rem]/plan-picker:[&:has(+[data-slot=choice-card])]:rounded-b-none has-[>[data-checked]]:z-1 after:hidden",
};

/** What can't be had stays readable: its price still says something. */
const disabledClasses =
  "has-[>[data-disabled]]:text-muted-foreground [&:has(>[data-disabled])>[data-slot]:not([role=radio])]:opacity-100!";

export interface PlanPickerPlanOwnProps {
  /** The plan, one of those that the PlanPicker has. */
  plan: PlanPickerOption;
  /** Below its price, such as PlanFeatures. A press on it chooses the plan, and one on a link doesn't. */
  children?: ReactNode | undefined;
}

export type PlanPickerPlanProps = PlanPickerPlanOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof PlanPickerPlanOwnProps>;

/**
 * One plan. `className` and `style` are its frame's, and every other prop goes to the radio button. A
 * plan without a price has a link in its place, and its frame takes them all.
 */
export const PlanPickerPlan = forwardRef<HTMLElement, PlanPickerPlanProps>(function PlanPickerPlan(
  { plan, className, style, children, ...props },
  ref,
) {
  const picker = usePicker("PlanPickerPlan");
  const { period, quantity, current, recommended, layout, size, isOnly } = picker;
  const { locale, money, words, priceLabels } = picker;
  const id = useId();
  const number = new Intl.NumberFormat(money.locale);

  const own = periodOf(plan, period);
  const isCustom = plan.price === "custom";
  const isCurrent = current?.plan === plan.id;
  const isOther = isCurrent && current.period !== undefined && current.period !== own;
  const isSmall = isTooSmall(plan, quantity);
  const isDisabled = Object.hasOwn(picker.disabledPlans, plan.id) || isSmall;
  const reason =
    picker.disabledPlans[plan.id] ??
    (isSmall ? words.tooSmall(number.format(plan.limit ?? 0), number.format(quantity)) : null);
  const single = plan.prices?.[own];
  const isMany = plan.unit !== undefined && single !== undefined && quantity !== 1;
  const isRecommended = recommended?.plan === plan.id;
  const isRow = layout === "rows";
  const amount = priceFor(together(plan, quantity), own)?.perMonth ?? single;
  // How many letters the price has: a long one is written smaller where it would stand out of its card.
  const letters =
    amount === undefined ? 0 : money.format(amount, { currency: plan.currency }).length;

  const body = (
    <div
      data-slot="plan-picker-plan"
      data-plan={plan.id}
      className={cn(
        columnClasses,
        "flex min-w-0 flex-wrap items-start justify-between gap-x-6 gap-y-2",
        !isRow && "@min-[40rem]/plan-picker:flex-col @min-[40rem]/plan-picker:flex-nowrap",
      )}
    >
      <div
        data-slot="plan-picker-head"
        className={cn(
          "flex min-w-0 flex-[1_1_9rem] flex-col gap-0.5",
          !isRow && "@min-[40rem]/plan-picker:flex-auto",
        )}
      >
        <div
          data-slot="plan-picker-names"
          // As high as the line of a neighbour with a Badge in it.
          className="flex min-h-5.5 min-w-0 flex-wrap items-center gap-x-2 gap-y-1"
        >
          <span
            id={`${id}name`}
            data-slot="plan-picker-name"
            className="min-w-0 font-medium wrap-anywhere"
          >
            {plan.name}
          </span>
          {isCurrent && (
            <Badge
              id={`${id}current`}
              variant="outline"
              data-slot="plan-picker-current"
              className={badgeClasses}
            >
              {words.current(isOther ? (current.period ?? null) : null)}
            </Badge>
          )}
          {isRecommended && (
            <Badge
              id={`${id}recommended`}
              data-slot="plan-picker-recommended"
              className={badgeClasses}
            >
              {words.recommended}
            </Badge>
          )}
        </div>
        {plan.description && (
          <p data-slot="plan-picker-description" className="text-muted-foreground wrap-anywhere">
            {plan.description}
          </p>
        )}
        {isMany && (
          <p data-slot="plan-picker-quantity" className="text-muted-foreground tabular-nums">
            <bdi suppressHydrationWarning>
              {words.quantity({
                quantity: number.format(quantity),
                price: money.format(single, { currency: plan.currency, trimZeros: true }),
                unit: plan.unit ?? "",
                period: own,
              })}
            </bdi>
          </p>
        )}
      </div>
      <div
        data-slot="plan-picker-price"
        className={cn(
          "@container min-w-0 flex-[0_1_14rem]",
          !isRow && "@min-[40rem]/plan-picker:w-full @min-[40rem]/plan-picker:flex-none",
        )}
      >
        <PlanPrice
          id={`${id}price`}
          plan={together(plan, quantity)}
          locale={locale}
          labels={priceLabels}
          // A digit is about 0.6 of the text's height wide.
          style={
            { "--glowyx-plan-price-fit": `${Math.floor(165 / (letters || 1))}cqi` } as CSSProperties
          }
          className={cn(
            "*:data-[slot=plan-price-charge]:text-muted-foreground",
            // There is room for one line, whatever the period.
            isRow
              ? "@min-[28rem]/plan-picker:*:data-[slot=plan-price-charge]:min-h-0!"
              : "@min-[28rem]/plan-picker:@max-[40rem]/plan-picker:*:data-[slot=plan-price-charge]:min-h-0!",
            size === "sm"
              ? "*:data-[slot=plan-price-charge]:min-h-8 *:data-[slot=plan-price-charge]:text-xs *:data-[slot=plan-price-line]:min-h-7 *:data-[slot=plan-price-line]:text-[min(1.25rem,var(--glowyx-plan-price-fit))] *:data-[slot=plan-price-line]:leading-7"
              : "*:data-[slot=plan-price-line]:min-h-8 *:data-[slot=plan-price-line]:text-[min(1.5rem,var(--glowyx-plan-price-fit))] *:data-[slot=plan-price-line]:leading-8",
          )}
          suppressHydrationWarning
        />
      </div>
    </div>
  );
  const isTold = (isDisabled && isThere(reason)) || isRecommended;
  const told = (
    <>
      {isDisabled && isThere(reason) && (
        <span data-slot="plan-picker-reason" className="block text-foreground">
          {reason}
        </span>
      )}
      {isRecommended && (
        <span data-slot="plan-picker-recommendation" className="block">
          {recommended.reason}
        </span>
      )}
    </>
  );
  const more = isThere(children) && (
    <div data-slot="plan-picker-more" className={`${columnClasses} mt-3 min-w-0`}>
      {children}
    </div>
  );

  if (isCustom || isOnly) {
    return (
      <div
        {...props}
        ref={ref as ForwardedRef<HTMLDivElement>}
        data-slot="choice-card"
        className={cn(
          choiceClasses.surface,
          choiceClasses.size[size],
          "grid cursor-auto grid-cols-[auto_auto_minmax(0,1fr)_auto_auto] content-start items-start gap-0",
          // Where the others have their radio button.
          !isOnly &&
            (size === "sm" ? "@min-[12rem]/plan-picker:ps-10" : "@min-[12rem]/plan-picker:ps-11"),
          !isOnly && joined[layout],
          className,
        )}
        style={style}
      >
        {body}
        {isTold && (
          <div
            data-slot="plan-picker-told"
            className={`${columnClasses} mt-2 text-muted-foreground`}
          >
            {told}
          </div>
        )}
        {more}
        {isCustom && (
          // biome-ignore lint/a11y/noStaticElementInteractions: it only keeps the arrow keys on the link from choosing another plan
          <div
            data-slot="plan-picker-action"
            className={`${columnClasses} mt-3`}
            onKeyDown={(event: KeyboardEvent) => {
              if (event.key.startsWith("Arrow")) event.stopPropagation();
            }}
          >
            <PlanAction
              plan={plan}
              quantity={plan.unit ? quantity : undefined}
              variant="outline"
              size="sm"
              className={cn("w-fit", !isRow && "@min-[40rem]/plan-picker:w-full")}
            />
          </div>
        )}
      </div>
    );
  }
  return (
    <RadioCard
      ref={ref}
      aria-labelledby={[
        `${id}name`,
        `${id}price`,
        isCurrent && `${id}current`,
        isRecommended && `${id}recommended`,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
      value={plan.id}
      size={size}
      disabled={isDisabled}
      className={cn(
        disabledClasses,
        joined[layout],
        "content-start not-has-[>[data-slot=choice-card-description]]:items-start not-has-[>[data-slot=choice-card-description]]:*:row-end-auto",
        className,
      )}
      style={style}
    >
      {body}
      {isTold && (
        <ChoiceCardDescription
          render={<div />}
          className="col-end-6 mt-2 @max-[12rem]/plan-picker:col-start-1"
        >
          {told}
        </ChoiceCardDescription>
      )}
      {more}
    </RadioCard>
  );
});

/** A day such as `"2027-01-06"`, or a moment in it: a Date, milliseconds or a text with its zone. */
export type PlanPickerDay = PlainDate | InstantLike;

export interface PlanPickerChangeOwnProps {
  /** When the new plan begins, or `"now"`. */
  startsAt?: PlanPickerDay | "now" | undefined;
  /** What is charged now, once your server has worked it out. */
  dueNow?: MoneyAmount | null | undefined;
  /** What is left of the present plan and taken off. */
  credit?: MoneyAmount | null | undefined;
  /** What is charged next, and when. */
  next?: { amount: MoneyAmount; date: PlanPickerDay } | null | undefined;
  /**
   * What goes with the change. Default: the features that a plan with a lower price lacks, by their texts. Give
   * your own where a text stands for a whole plan, as "Everything in Studio" does. An empty list says nothing.
   */
  losses?: readonly string[] | undefined;
  /** Your server is still working it out. The last figures stay, faded. Default `false`. */
  loading?: boolean | undefined;
  /** Says that it couldn't be worked out: `true`, or a message of yours. */
  error?: ReactNode | undefined;
  /** Adds a button to the error. */
  onRetry?: (() => void) | undefined;
  /** The time zone that the days are in. Default: that of the provider around it, or the visitor's. */
  timeZone?: string | undefined;
}

export type PlanPickerChangeProps = PlanPickerChangeOwnProps &
  Omit<PartProps<"div">, keyof PlanPickerChangeOwnProps>;

/** "Storage 10 GB" */
const featureText = ({ text, value }: PlanFeature) => (value ? `${text} ${value}` : text);

/** What the plan had that the new one lacks. Only on the way down: a larger one says "Everything in Studio". */
function lossesOf(picker: Picker, to: Plan): string[] {
  const { plans, current, period, quantity } = picker;
  const from = plans.find(({ id }) => id === current?.plan);
  if (!from || from === to) return [];
  const before = perMonth(from, current?.period ?? periodOf(from, period), quantity);
  const after = perMonth(to, periodOf(to, period), quantity);
  if (before === null || after === null || compareDecimals(after, before) >= 0) return [];
  const kept = new Set(to.features.filter((one) => one.included !== false).map(featureText));
  return from.features
    .filter((one) => one.included !== false)
    .map(featureText)
    .filter((text) => !kept.has(text));
}

/** What follows from the choice: when it begins, what is due, and what goes. Without a choice it draws nothing. */
export const PlanPickerChange = forwardRef<HTMLElement, PlanPickerChangeProps>(
  function PlanPickerChange(
    {
      startsAt,
      dueNow,
      credit,
      next,
      losses: givenLosses,
      loading = false,
      error,
      onRetry,
      timeZone: givenZone,
      children,
      ...props
    },
    ref,
  ) {
    const picker = usePicker("PlanPickerChange");
    const { chosen, period, quantity, current, locale, money, words, size, announce } = picker;
    const dates = useDateSettings({ locale, timeZone: givenZone });
    const hasFailed = isThere(error) || error === true;

    const write = (day: PlanPickerDay) => {
      const plain = isPlainDate(day) ? day : toWallTime(day, dates.timeZone).slice(0, 10);
      const parts = { day: "numeric", month: "long", year: "numeric" } as const;
      return formatDate(plain as PlainDate, { locale: dates.locale, parts });
    };
    // Without a plan there is no currency either, and nothing is drawn.
    const currency = chosen?.currency;
    const price = (amount: MoneyAmount) => (currency ? money.format(amount, { currency }) : "");
    const isGiven = <T,>(amount: T | null | undefined): amount is T =>
      amount !== null && amount !== undefined;
    const fresh = [
      isGiven(credit) && {
        id: "credit",
        label: words.credit,
        value: price(multiplyMoney(credit, -1, currency ?? "EUR")),
      },
      isGiven(dueNow) && { id: "due", label: words.dueNow, value: price(dueNow) },
      isGiven(next) && {
        id: "next",
        label: words.next,
        value: words.nextPayment(price(next.amount), write(next.date)),
      },
    ].filter((row) => row !== false);
    // The figures that were there stay until there are new ones.
    const [kept, setKept] = useState(fresh);
    const isNew = JSON.stringify(fresh) !== JSON.stringify(kept);
    if (!loading && isNew) setKept(fresh);
    const rows = loading ? kept : fresh;

    const own = chosen && periodOf(chosen, period);
    const isSame =
      chosen !== undefined &&
      chosen.id === current?.plan &&
      (current.period === undefined || current.period === own) &&
      (current.quantity === undefined || current.quantity === quantity);
    const lost = chosen && !isSame ? [...new Set(givenLosses ?? lossesOf(picker, chosen))] : [];
    const title = chosen ? words.change(chosen.name, chosen.prices ? (own ?? null) : null) : "";
    const starts =
      startsAt === undefined ? "" : words.starts(startsAt === "now" ? null : write(startsAt));

    const says = !chosen
      ? ""
      : isSame
        ? words.unchanged
        : hasFailed
          ? // An element of yours can't be read out from here, so the usual words stand for it.
            typeof error === "string"
            ? error
            : words.failed
          : [
              title,
              starts,
              ...rows.map(({ label, value }) => `${label}: ${value}`),
              lost.length > 0 && `${words.losses}: ${lost.join(", ")}`,
            ]
              .filter(Boolean)
              .join(". ");
    const heard = useRef(says);
    useEffect(() => {
      // Not what was there when the page came, and nothing before the figures are there.
      if (loading || heard.current === says) return;
      heard.current = says;
      announce(says);
    }, [announce, loading, says]);

    const isSmall = size === "sm";
    const old = cn(
      "transition-opacity duration-150 motion-reduce:transition-none",
      // Not for an answer that comes at once.
      loading && "opacity-60 delay-200",
    );
    const element = usePart(
      "div",
      "plan-picker-change",
      cn(
        "flex min-w-0 flex-col rounded-lg bg-muted text-foreground wrap-anywhere",
        isSmall ? "gap-2 p-3 text-[0.8125rem]/5" : "gap-3 p-4 text-sm",
      ),
      {
        ...props,
        children: isSame ? (
          <p data-slot="plan-picker-unchanged">{words.unchanged}</p>
        ) : (
          <>
            <p data-slot="plan-picker-to" className="flex flex-wrap gap-x-2">
              <span data-slot="plan-picker-to-name" className="font-medium">
                {title}
              </span>{" "}
              {starts && (
                <span data-slot="plan-picker-starts" className={cn("text-muted-foreground", old)}>
                  {starts}
                </span>
              )}
            </p>
            {hasFailed ? (
              <div data-slot="plan-picker-failed" className="flex flex-col items-start gap-2">
                <InlineMessage tone="error" toneLabel={words.error} size={size}>
                  {error === true ? words.failed : error}
                </InlineMessage>
                {onRetry && (
                  <Button size="sm" variant="outline" loading={loading} onClick={onRetry}>
                    {words.retry}
                  </Button>
                )}
              </div>
            ) : (
              (rows.length > 0 || loading) && (
                <dl
                  data-slot="plan-picker-figures"
                  className={cn("flex flex-col gap-1 tabular-nums", rows.length > 0 && old)}
                >
                  {rows.map(({ id, label, value }) => (
                    <div
                      key={id}
                      data-slot="plan-picker-figure"
                      data-figure={id}
                      className="flex flex-wrap justify-between gap-x-4 data-[figure=due]:font-semibold"
                    >
                      <dt data-slot="plan-picker-figure-label">{label}</dt>
                      <dd data-slot="plan-picker-figure-value">
                        <bdi>{value}</bdi>
                      </dd>
                    </div>
                  ))}
                  {rows.length === 0 && (
                    <div data-slot="plan-picker-figure" className="flex justify-between gap-x-4">
                      <dt data-slot="plan-picker-figure-label">{words.dueNow}</dt>
                      <dd
                        data-slot="plan-picker-figure-value"
                        className="relative flex h-lh items-center"
                      >
                        <Skeleton className="h-3.5 w-16 bg-foreground/10" />
                        <span data-slot="plan-picker-loading" className="sr-only">
                          {words.loading}
                        </span>
                      </dd>
                    </div>
                  )}
                </dl>
              )
            )}
            {lost.length > 0 && (
              <div data-slot="plan-picker-losses" className="flex flex-col gap-1">
                <p data-slot="plan-picker-losses-title" className="font-medium">
                  {words.losses}
                </p>
                <ul
                  // biome-ignore lint/a11y/noRedundantRoles: Safari takes the role from a list without bullets.
                  role="list"
                  data-slot="plan-picker-losses-list"
                  className="m-0 flex list-none flex-col gap-1 p-0"
                >
                  {lost.map((text) => (
                    <li key={text} data-slot="plan-picker-loss" className="flex min-w-0 gap-2">
                      <span
                        data-slot="plan-picker-loss-mark"
                        className="flex h-lh shrink-0 items-center text-muted-foreground"
                      >
                        <MinusIcon aria-hidden="true" className="size-3.5" />
                      </span>
                      {text}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {children}
          </>
        ),
      },
      ref,
      { "aria-busy": loading || undefined },
    );
    return chosen ? element : null;
  },
);

"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
} from "react";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { type MoneySettings, useMoney } from "../../hooks/use-money.js";
import { choiceClasses } from "../../lib/choice-styles.js";
import { type MoneyAmount, percentOff } from "../../lib/money.js";
import { Badge } from "./badge.js";
import { ChoiceCardDescription, ChoiceCardTitle, RadioCard } from "./choice-card.js";
import { FormValue } from "./form-value.js";
import { Price } from "./price.js";
import { RadioGroup } from "./radio-group.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.js";

export type SubscriptionValue = { type: "once" } | { type: "regular"; every: string };

export interface SubscriptionInterval {
  /** What the form sends, and `every` holds. */
  value: string;
  /** The words after "Every": "month", "other week". Nothing is reckoned with it. */
  label: string;
}

export interface SubscriptionOnce {
  /** The price of one delivery. */
  price: MoneyAmount;
  /** Takes the way out of use, and says why: "Only as a subscription". */
  unavailable?: string | undefined;
}

export interface SubscriptionRegular {
  /** The price of one delivery, or of one `period`. */
  price: MoneyAmount;
  /** The former price. Without it, the saving is reckoned from the price of buying once. */
  was?: MoneyAmount | undefined;
  /** What the price is for when it isn't one delivery: "month" writes "€12.00/month". */
  period?: string | undefined;
  /** How often it can come. A single one is text, and no list to open. */
  intervals: readonly SubscriptionInterval[];
  /** How it ends and what it costs later: "Pause or stop whenever you like." It is never left out. */
  terms: ReactNode;
  /** Takes the way out of use, and says why. */
  unavailable?: string | undefined;
}

export interface SubscriptionTrial {
  price: MoneyAmount;
  /** What the lower price is for: "the first box". */
  length: string;
}

export interface SubscriptionOptionsLabels {
  /** The name of the choice. Default "How to buy". */
  name: string;
  /** The titles of the two ways. Default "Once" and "Regularly". */
  once: string;
  regular: string;
  /** Stands before the list of intervals, and names it. Default "Every". */
  every: string;
  /** Default "Save 15%". */
  save: (saving: string) => string;
  /** The price at the start, and the one after it. Default "€9.00 for the first box" and "then €24.00". */
  trial: (price: string, length: string) => string;
  later: (price: string) => string;
  /** What a screen reader reads for a price with a period. Default "€12.00 per month". */
  per: (price: string, period: string) => string;
  /** The whole choice, for a screen reader. Default "Once, €20.00". */
  onceName: (choice: { title: string; price: string }) => string;
  /** Default "Regularly, €17.00 every month, save 15%". */
  regularName: (choice: {
    title: string;
    price: string;
    every: string;
    period: string | undefined;
    /** The words for the start, when there is a trial. */
    trial: string | undefined;
    saving: string | undefined;
  }) => string;
}

const defaultLabels: SubscriptionOptionsLabels = {
  name: "How to buy",
  once: "Once",
  regular: "Regularly",
  every: "Every",
  save: (saving) => `Save ${saving}`,
  trial: (price, length) => `${price} for ${length}`,
  later: (price) => `then ${price}`,
  per: (price, period) => `${price} per ${period}`,
  onceName: ({ title, price }) => `${title}, ${price}`,
  regularName: ({ title, price, every, period, trial, saving }) =>
    [
      title,
      trial,
      `${trial ? "then " : ""}${price}${period ? "," : ""} every ${every}`,
      saving && `save ${saving}`,
    ]
      .filter(Boolean)
      .join(", "),
};

export interface SubscriptionOptionsOwnProps extends Pick<MoneySettings, "currency" | "locale"> {
  /** What is chosen. `null` is nothing yet. */
  value?: SubscriptionValue | null | undefined;
  /** The same at the start, and after a form's reset. Default `null`: nothing is chosen for people. */
  defaultValue?: SubscriptionValue | null | undefined;
  onValueChange?: ((value: SubscriptionValue) => void) | undefined;
  /** Buying a single time. Without it, only the other way is there, as text. */
  once?: SubscriptionOnce | undefined;
  /** Getting it again and again. */
  regular?: SubscriptionRegular | undefined;
  /** A lower price at the start. The later one stands beside it, in the same size. */
  trial?: SubscriptionTrial | undefined;
  /** Default `"once-first"`. */
  order?: "once-first" | "regular-first" | undefined;
  /** Two frames, or two rows in one. Default `"cards"`. */
  variant?: "cards" | "rows" | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The name in the form's data: "once" or "regular". How often is sent as `<name>-every`. */
  name?: string | undefined;
  required?: boolean | undefined;
  disabled?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<SubscriptionOptionsLabels> | undefined;
}

export type SubscriptionOptionsProps = SubscriptionOptionsOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof SubscriptionOptionsOwnProps | "children">;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warnOfTerms(): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  console.warn(
    "Glowyx UI: SubscriptionOptions has no `regular.terms`. Say how people can stop, and what it costs later, before they choose it.",
  );
}

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

const rowClasses = {
  // One frame out of two, with one line between them. The chosen one's border lies on top.
  first: "rounded-b-none after:hidden has-[>[data-checked]]:z-1",
  last: "-mt-px rounded-t-none after:hidden has-[>[data-checked]]:z-1",
};

/** What can't be had stays readable, since the prices still say something. Only its controls are dimmed. */
const disabledClasses =
  "has-[>[data-disabled]]:text-muted-foreground [&:has(>[data-disabled])>[data-slot]:not([role=radio])]:opacity-100!";

/** Buying once or getting it regularly, with how often, what it saves and how it ends. */
export const SubscriptionOptions = forwardRef<HTMLDivElement, SubscriptionOptionsProps>(
  function SubscriptionOptions(
    {
      value: valueProp,
      defaultValue = null,
      onValueChange,
      once,
      regular,
      trial,
      order = "once-first",
      variant = "cards",
      size = "md",
      name,
      required,
      disabled = false,
      currency,
      locale,
      labels,
      className,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      ...props
    },
    forwardedRef,
  ) {
    const everyId = useId();
    const alone = useRef<HTMLDivElement>(null);
    // The one thing to press where there is only one way. The label of a Field leads to it.
    const onlyList = useMemo(
      () => ({
        get current() {
          return alone.current?.querySelector<HTMLElement>("button") ?? null;
        },
      }),
      [],
    );
    const { key, ref } = useFormReset(forwardedRef);
    const [value, setValue] = useResetValue(key, valueProp, defaultValue);
    // Kept while the other way is chosen, so that it is still there when people come back.
    const [kept, setKept] = useResetValue<string | null>(key, undefined, null);
    const money = useMoney({ currency, locale }, "SubscriptionOptions");
    const words = { ...defaultLabels, ...labels };

    const hasTerms = !regular || Boolean(regular.terms);
    useEffect(() => {
      if (!hasTerms) warnOfTerms();
    }, [hasTerms]);

    const intervals = regular?.intervals ?? [];
    // Another product may not come as often as the one before.
    const still = intervals.some((interval) => interval.value === kept) ? kept : undefined;
    const every = (value?.type === "regular" ? value.every : still) ?? intervals[0]?.value ?? "";
    const rhythm = intervals.find((interval) => interval.value === every)?.label ?? every;
    const isAlone = !once || !regular;

    const choose = (type: SubscriptionValue["type"], next = every) => {
      setKept(next);
      if (type === "once" ? value?.type === type : value?.type === type && value.every === next)
        return;
      const chosen: SubscriptionValue = type === "once" ? { type } : { type, every: next };
      setValue(chosen);
      onValueChange?.(chosen);
    };

    const former = regular && (regular.was ?? once?.price);
    const percent =
      regular && former !== undefined && !regular.period ? percentOff(regular.price, former) : null;
    const saving = percent
      ? new Intl.NumberFormat(money.locale, { style: "percent" }).format(percent / 100)
      : undefined;

    const priceClasses =
      "ms-3 min-w-0 text-end font-medium [[data-slot=choice-card]>&]:col-start-4 [[data-slot=choice-card]>&]:row-span-2 [[data-slot=choice-card]>&]:row-start-1";

    const drawRhythm = (canChoose: boolean, sentName: string | undefined) => (
      <div
        data-slot="subscription-options-every"
        className="mt-2 flex min-w-0 flex-wrap items-center gap-2 [[data-slot=choice-card]>&]:col-span-2 [[data-slot=choice-card]>&]:col-start-3"
      >
        <span id={everyId} data-slot="subscription-options-every-label">
          {words.every}
        </span>
        {intervals.length > 1 ? (
          // In a Field, the list would take the Field's name and label, which are the choice's.
          <BaseField.Root render={contentsOnly}>
            <Select
              items={intervals}
              value={every}
              name={sentName}
              disabled={!canChoose}
              onOpenChange={(open) => {
                if (open) choose("regular");
              }}
              onValueChange={(next) => {
                if (typeof next === "string") choose("regular", next);
              }}
            >
              <SelectTrigger
                size="sm"
                aria-labelledby={everyId}
                className="w-fit min-w-32 max-w-full"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {intervals.map((interval) => (
                  <SelectItem key={interval.value} value={interval.value}>
                    {interval.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </BaseField.Root>
        ) : (
          <>
            <span data-slot="subscription-options-interval" className="-ms-1 font-medium">
              {rhythm}
            </span>
            {sentName && (
              <BaseField.Root render={contentsOnly}>
                <FormValue name={sentName} value={every} disabled={!canChoose} focusRef={onlyList}>
                  {() => null}
                </FormValue>
              </BaseField.Root>
            )}
          </>
        )}
      </div>
    );

    /** `off`: the whole is out of use, by itself or by its Field. */
    const isOut = (type: SubscriptionValue["type"], off = disabled) =>
      off || (type === "once" ? once : regular)?.unavailable !== undefined;
    const settingsOf = (type: SubscriptionValue["type"], off: boolean) =>
      ({
        currency,
        locale,
        size,
        free: false,
        tone: isOut(type, off) ? "muted" : "default",
        // As high as the line of the title beside it.
        className: "leading-5",
      }) as const;
    const drawPrice = (type: SubscriptionValue["type"], off: boolean) =>
      type === "once" ? (
        <span data-slot="subscription-options-price" className={priceClasses}>
          {once && <Price value={once.price} {...settingsOf(type, off)} />}
        </span>
      ) : (
        <span data-slot="subscription-options-price" className={priceClasses}>
          {regular && trial && (
            <span
              data-slot="subscription-options-trial"
              className="block font-semibold tabular-nums"
            >
              {/* On a page from right to left "€9.00 for the first box" would change its order. */}
              <bdi suppressHydrationWarning>
                {words.trial(money.format(trial.price), trial.length)}
              </bdi>
            </span>
          )}
          {regular && trial ? (
            <span
              data-slot="subscription-options-later"
              className="block font-semibold tabular-nums"
            >
              <bdi suppressHydrationWarning>
                {words.later(
                  regular.period
                    ? words.per(money.format(regular.price), regular.period)
                    : money.format(regular.price),
                )}
              </bdi>
            </span>
          ) : (
            regular && (
              <Price
                value={regular.price}
                was={regular.was}
                period={regular.period}
                labels={{ per: words.per }}
                {...settingsOf(type, off)}
              />
            )
          )}
        </span>
      );

    const chip = saving && (
      <Badge
        variant="secondary"
        className="-my-0.5 bg-accent text-accent-foreground"
        suppressHydrationWarning
      >
        {words.save(saving)}
      </Badge>
    );
    const terms = (type: SubscriptionValue["type"]) =>
      type === "once" ? once?.unavailable : (regular?.unavailable ?? regular?.terms);
    const muted = "text-[0.8125rem] text-muted-foreground";
    const titleClasses = "flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1";

    if (isAlone) {
      const type = regular ? "regular" : "once";
      const { "aria-describedby": ariaDescribedBy, ...rest } = props;
      if (!once && !regular) return null;
      return (
        <div
          ref={ref as ForwardedRef<HTMLDivElement>}
          data-slot="subscription-options"
          data-variant={variant}
          data-size={size}
          className={cn(
            choiceClasses.surface,
            choiceClasses.size[size],
            "relative w-full cursor-auto flex-col gap-0",
            className,
          )}
          {...rest}
        >
          <FormValue value={type} name={name} disabled={isOut(type)} focusRef={onlyList}>
            {(field) => {
              const labelledBy = ariaLabelledBy ?? field["aria-labelledby"];
              const describedBy = [ariaDescribedBy, field["aria-describedby"]].filter(Boolean);
              return (
                // biome-ignore lint/a11y/useSemanticElements: a fieldset has a look and a least width of its own
                <div
                  ref={alone}
                  role="group"
                  aria-label={labelledBy ? undefined : (ariaLabel ?? words.name)}
                  aria-labelledby={labelledBy}
                  aria-describedby={describedBy.join(" ") || undefined}
                  data-slot="subscription-options-way"
                  className={cn("min-w-0", field.disabled && "text-muted-foreground")}
                  onFocus={field.onFocus}
                  onBlur={field.onBlur}
                >
                  <div
                    data-slot="subscription-options-line"
                    className="flex items-start justify-between"
                  >
                    <span
                      data-slot="subscription-options-title"
                      className={cn(titleClasses, "font-medium")}
                    >
                      {words[type]}
                      {type === "regular" && chip}
                    </span>
                    {drawPrice(type, field.disabled)}
                  </div>
                  {type === "regular" && drawRhythm(!field.disabled, name && `${name}-every`)}
                  {terms(type) && (
                    <div data-slot="subscription-options-terms" className={cn("mt-2", muted)}>
                      {terms(type)}
                    </div>
                  )}
                </div>
              );
            }}
          </FormValue>
        </div>
      );
    }

    const types =
      order === "once-first" ? (["once", "regular"] as const) : (["regular", "once"] as const);
    const isRegular = value?.type === "regular";

    const drawCard = (type: SubscriptionValue["type"], i: number, off: boolean) => {
      const unavailable = (type === "once" ? once : regular)?.unavailable !== undefined;
      const written = money.format((type === "once" ? once : regular)?.price ?? 0);
      return (
        <RadioCard
          key={type}
          value={type}
          size={size}
          disabled={unavailable}
          className={cn(
            disabledClasses,
            variant === "rows" && rowClasses[i === 0 ? "first" : "last"],
          )}
          aria-label={
            type === "once"
              ? words.onceName({ title: words.once, price: written })
              : words.regularName({
                  title: words.regular,
                  price: regular?.period ? words.per(written, regular.period) : written,
                  every: rhythm,
                  period: regular?.period,
                  trial: trial && words.trial(money.format(trial.price), trial.length),
                  saving,
                })
          }
          suppressHydrationWarning
        >
          <ChoiceCardTitle className={titleClasses}>
            <span data-slot="subscription-options-title">{words[type]}</span>
            {type === "regular" && chip}
          </ChoiceCardTitle>
          {drawPrice(type, off)}
          {type === "regular" &&
            drawRhythm(!off && !unavailable, isRegular && name ? `${name}-every` : undefined)}
          {terms(type) && (
            <ChoiceCardDescription render={<div />} className={cn("col-span-2 mt-2", muted)}>
              {terms(type)}
            </ChoiceCardDescription>
          )}
        </RadioCard>
      );
    };

    return (
      <RadioGroup<SubscriptionValue["type"] | null>
        ref={ref}
        // The label of a Field goes before the name, but not before undefined.
        {...(ariaLabelledBy
          ? { "aria-labelledby": ariaLabelledBy }
          : { "aria-label": ariaLabel ?? words.name })}
        data-slot="subscription-options"
        data-variant={variant}
        data-size={size}
        name={name}
        required={required}
        disabled={disabled}
        value={value?.type ?? null}
        onValueChange={(type) => {
          if (type) choose(type);
        }}
        className={cn("w-full", variant === "rows" && "gap-0", className)}
        {...props}
        // Only here is it known whether a Field around it takes it out of use.
        render={(group, { disabled: off }) => (
          <div {...group}>{types.map((type, i) => drawCard(type, i, off))}</div>
        )}
      />
    );
  },
);

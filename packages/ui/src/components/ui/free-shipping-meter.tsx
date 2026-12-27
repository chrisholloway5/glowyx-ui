"use client";

import { cn } from "cn";
import { CheckIcon, GiftIcon, TagIcon, TruckIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useRef,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { type MoneySettings, useMoney } from "../../hooks/use-money.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { type MoneyAmount, sumMoney } from "../../lib/money.js";
import { Meter } from "./meter.js";

export interface FreeShippingMeterGoal {
  /** The worth of the cart, or the number of items, from which on it is reached. */
  at: MoneyAmount;
  /** What there is to get, as it stands in the middle of a sentence: "free delivery", "a gift". */
  label: string;
  /**
   * For `steps` and `text`. Default a van for the first goal and a gift for the rest, or a tag for
   * items. `null` leaves it out.
   */
  icon?: ReactNode | undefined;
}

export interface FreeShippingMeterLabels {
  /** What `goal` is called. Default "free delivery". */
  goal: string;
  /** For an empty cart. Default "Free delivery from €50". */
  from: (goal: string, at: string) => string;
  /** Default "€8.40 to free delivery", and "2 more for 3 for 2" for items. */
  missing: (missing: string, goal: string) => string;
  /** Default "You get free delivery". Said aloud with the goals just reached. */
  reached: (goals: readonly string[]) => string;
  /** What a screen reader reads for a step. Default "Free delivery, €8.40 to go". */
  stepMissing: (goal: string, missing: string) => string;
  /** The same for one that is reached. Default "Free delivery, reached". */
  stepReached: (goal: string) => string;
}

export interface FreeShippingMeterOwnProps
  extends Pick<MoneySettings, "currency" | "locale" | "trimZeros"> {
  /**
   * What the cart comes to, or how many items count. Pass what your rule counts: before or after
   * discounts, without vouchers. `null` while it isn't known.
   */
  value: MoneyAmount | null | undefined;
  /** The one goal, when it is free delivery. */
  goal?: MoneyAmount | undefined;
  /** Several goals, or one of another kind. In any order. */
  goals?: readonly FreeShippingMeterGoal[] | undefined;
  /** Whether the numbers are money or a count of goods. Default `"money"`. */
  unit?: "money" | "items" | undefined;
  /**
   * A bar below the sentence, a line with a mark for each goal, or the sentence alone with an icon.
   * Default `"bar"`.
   */
  variant?: "bar" | "steps" | "text" | undefined;
  /** Text of 13 or 14px, and a line of 4 or 8px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The colour on the way. Once the last goal is reached it is always that of success. Default `"brand"`. */
  tone?: "brand" | "success" | undefined;
  /** Takes it off the page once every goal is reached. Default `false`. */
  hideReached?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<FreeShippingMeterLabels> | undefined;
}

export type FreeShippingMeterProps = FreeShippingMeterOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, "children">;

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const defaultLabels: FreeShippingMeterLabels = {
  goal: "free delivery",
  from: (goal, at) => `${capital(goal)} from ${at}`,
  missing: (missing, goal) => `${missing} to ${goal}`,
  reached: (goals) =>
    `You get ${[goals.slice(0, -1).join(", "), ...goals.slice(-1)].filter(Boolean).join(" and ")}`,
  stepMissing: (goal, missing) => `${capital(goal)}, ${missing} to go`,
  stepReached: (goal) => `${capital(goal)}, reached`,
};
const itemLabels: Partial<FreeShippingMeterLabels> = {
  from: (goal, at) => `${capital(goal)} from ${at} ${at === "1" ? "item" : "items"}`,
  missing: (missing, goal) => `${missing} more for ${goal}`,
};

/** 0 for a cart that is empty, or not known. */
const amountOf = (value: MoneyAmount | null | undefined): MoneyAmount =>
  value != null && Number(value) > 0 ? value : 0;

/** Where the amount stands in the sentence. The 3 of "3 for 2" is part of the goal's name and isn't it. */
function placeIn(sentence: string, amount: string, goal: string): number {
  const name = sentence.toLowerCase().indexOf(goal.toLowerCase());
  let at = sentence.indexOf(amount);
  if (name >= 0 && at >= name && at < name + goal.length) {
    at = sentence.indexOf(amount, name + goal.length);
  }
  return at;
}

const markColors = {
  brand: "border-transparent bg-primary text-primary-foreground",
  success: "border-transparent bg-success text-success-foreground",
  ahead: "border-input bg-card text-muted-foreground",
};

/** In rem: a name is this wide on a line that is at least 20rem, or there is only the next one. */
const NAME = 5;
const LINE = 20;

/**
 * The row of each name, as shares of the line: below, above it where it would meet the one before, or
 * none where it would meet one in both. The last name ends with the line, so it needs more room.
 */
function rowsOf(places: readonly number[]): ("below" | "above" | undefined)[] {
  const last: { below: number; above: number } = { below: -1, above: -1 };
  return places.map((place) => {
    const start = Math.min(Math.max(place - NAME / LINE / 2, 0), 1 - NAME / LINE);
    const row = (["below", "above"] as const).find((side) => last[side] <= start);
    if (row) last[row] = start + NAME / LINE;
    return row;
  });
}

/**
 * How much is missing until free delivery, a gift or a lower price: a sentence, and a bar that helps.
 * It works out the sentence from the amount you pass, and says aloud when a goal is reached.
 */
export const FreeShippingMeter = forwardRef<HTMLDivElement, FreeShippingMeterProps>(
  function FreeShippingMeter(
    {
      value: givenValue,
      goal,
      goals: givenGoals,
      unit = "money",
      variant = "bar",
      size = "md",
      tone = "brand",
      hideReached = false,
      currency,
      locale,
      trimZeros = true,
      labels,
      className,
      ...props
    },
    ref,
  ) {
    const money = useMoney({ currency, locale, trimZeros }, "FreeShippingMeter");
    const words = { ...defaultLabels, ...(unit === "items" && itemLabels), ...labels };
    const { announce, region } = useAnnounce();
    const reducedMotion = useReducedMotion();
    const light = useRef<HTMLSpanElement>(null);

    const isMoney = unit === "money" && money.currency !== undefined;
    const given = amountOf(givenValue);
    // In cents: 0.1 and 0.2 less 0.3 leaves 0.00000000000000006 in a cart that is empty.
    const value = isMoney && given !== 0 ? sumMoney([given], money.currency as string) : given;
    const write = (amount: MoneyAmount) =>
      unit === "items"
        ? new Intl.NumberFormat(money.locale).format(Number(amount))
        : money.format(amount);
    /** In cents too, or 50 less 41.60 would be 8.399999999999999. */
    const missingTo = (at: MoneyAmount) =>
      isMoney
        ? sumMoney([at, `-${value}`], money.currency as string)
        : Number((Number(at) - Number(value)).toPrecision(12));

    const goals = (givenGoals ?? (goal == null ? [] : [{ at: goal, label: words.goal }]))
      .filter(({ at }) => Number(at) > 0)
      .sort((a, b) => Number(a.at) - Number(b.at))
      .map((each: FreeShippingMeterGoal, index) => {
        const missing = missingTo(each.at);
        return { ...each, index, missing, isReached: Number(missing) <= 0 };
      });
    const next = goals.find(({ isReached }) => !isReached);
    const last = goals[goals.length - 1];
    const count = next ? next.index : goals.length;

    const isEmpty = Number(value) === 0;
    const amount = next ? write(isEmpty ? next.at : next.missing) : "";
    const sentence = !next
      ? words.reached(goals.map(({ label }) => label))
      : isEmpty
        ? words.from(next.label, amount)
        : words.missing(amount, next.label);

    // Another country has other goals, and to pass one by that isn't to reach it.
    const rule = `${unit} ${money.currency} ${goals.map(({ at }) => at).join(" ")}`;
    const isKnown = givenValue != null;
    const before = useRef({ rule, isKnown, count });
    const sayChange = useStableCallback((from: number) => {
      if (count < from) {
        announce(sentence);
        return;
      }
      announce(words.reached(goals.slice(from, count).map(({ label }) => label)));
      const beam = light.current;
      if (!beam || reducedMotion) return;
      const way = getComputedStyle(beam).direction === "rtl" ? -1 : 1;
      beam.animate?.(
        [
          { opacity: 1, transform: `translateX(${way * -100}%)` },
          { opacity: 1, transform: `translateX(${way * 300}%)` },
        ],
        { duration: 900, easing: "ease-in-out" },
      );
    });
    useEffect(() => {
      const was = before.current;
      before.current = { rule, isKnown, count };
      // Neither at first load, nor when the cart has only just been read.
      if (was.rule === rule && was.isKnown && isKnown && was.count !== count) sayChange(was.count);
    }, [rule, isKnown, count, sayChange]);

    if (!last) return null;
    const isHidden = hideReached && !next;
    const color = next ? tone : "success";
    const isSmall = size === "sm";
    const hasLine = !isEmpty && variant !== "text";

    const at = next ? placeIn(sentence, amount, next.label) : -1;
    const iconOf = ({ index, icon }: { index: number; icon?: ReactNode | undefined }) => {
      const Own = unit === "items" ? TagIcon : index === 0 ? TruckIcon : GiftIcon;
      return icon === undefined ? <Own /> : icon;
    };
    const sign = !next ? <CheckIcon /> : variant === "text" && iconOf(next);
    const message = (
      <p
        data-slot="free-shipping-meter-message"
        className="m-0 flex min-w-0 items-start gap-1.5 text-foreground"
      >
        {sign && (
          <span
            aria-hidden="true"
            data-slot="free-shipping-meter-icon"
            className={cn(
              "flex h-lh shrink-0 items-center forced-colors:text-[CanvasText] [&_svg]:size-4",
              color === "success" ? "text-success" : "text-primary",
            )}
          >
            {sign}
          </span>
        )}
        {/* `auto`: on a page from right to left "€8.40 to free delivery" would begin with its end. */}
        <span
          data-slot="free-shipping-meter-text"
          dir="auto"
          className={cn("min-w-0 wrap-break-word tabular-nums", !next && "font-medium")}
        >
          {at < 0 ? (
            sentence
          ) : (
            <>
              {sentence.slice(0, at)}
              <strong
                data-slot="free-shipping-meter-amount"
                className="font-semibold"
                suppressHydrationWarning
              >
                {amount}
              </strong>
              {sentence.slice(at + amount.length)}
            </>
          )}
        </span>
      </p>
    );

    const isSteps = variant === "steps";
    const placeOf = (at: MoneyAmount) => Number(at) / Number(last.at);
    // Hidden from screen readers: the sentence stands beside it and would be read twice.
    const line = (
      <div
        aria-hidden="true"
        data-slot="free-shipping-meter-line"
        className={cn("relative", isSteps && "col-start-1 row-start-2 self-center")}
      >
        <Meter
          aria-label={sentence}
          value={Math.min(Number(value), Number(last.at))}
          max={Number(last.at)}
          size={isSmall ? "sm" : "md"}
          tone={color}
          marks={isSteps ? undefined : goals.slice(0, -1).map(({ at }) => Number(at))}
          getAriaValueText={() => sentence}
          className={cn(
            // Meter's own bar, as thick as the light that runs over it.
            isSmall
              ? "[&_[data-slot=meter-track]]:h-(--glowyx-free-shipping-meter-height,--spacing(1))"
              : "[&_[data-slot=meter-track]]:h-(--glowyx-free-shipping-meter-height,--spacing(2))",
            "[&_[data-slot=meter-indicator]]:transition-[width,background-color] [&_[data-slot=meter-indicator]]:duration-300 motion-reduce:[&_[data-slot=meter-indicator]]:transition-none",
          )}
        />
        <span
          data-slot="free-shipping-meter-shine"
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 overflow-hidden rounded-full",
            isSmall
              ? "h-(--glowyx-free-shipping-meter-height,--spacing(1))"
              : "h-(--glowyx-free-shipping-meter-height,--spacing(2))",
          )}
        >
          <span
            ref={light}
            data-slot="free-shipping-meter-light"
            className="block h-full w-1/3 bg-linear-to-r from-transparent via-background/80 to-transparent opacity-0"
          />
        </span>
      </div>
    );

    const rows = rowsOf(goals.map(({ at }) => placeOf(at)));
    const mark = isSmall ? "1.25rem" : "1.5rem";
    const steps = (
      <div data-slot="free-shipping-meter-steps" className="grid grid-rows-[auto_auto_auto]">
        {line}
        <ol
          data-slot="free-shipping-meter-goals"
          className="relative col-start-1 row-span-3 row-start-1 m-0 grid list-none grid-rows-subgrid p-0"
        >
          {goals.map((goal) => {
            const { at, label, index, missing, isReached } = goal;
            const place = placeOf(at);
            const row = rows[index];
            return (
              <li
                key={index}
                data-slot="free-shipping-meter-goal"
                data-reached={isReached ? "" : undefined}
                className="col-start-1 row-span-3 row-start-1 grid min-w-0 grid-rows-subgrid"
              >
                <span
                  data-slot="free-shipping-meter-step"
                  className="sr-only"
                  suppressHydrationWarning
                >
                  {isReached ? words.stepReached(label) : words.stepMissing(label, write(missing))}
                </span>
                <span
                  aria-hidden="true"
                  data-slot="free-shipping-meter-mark"
                  style={{ marginInlineStart: `calc((100% - ${mark}) * ${place})` }}
                  className={cn(
                    "row-start-2 box-border flex items-center justify-center rounded-full border transition-colors duration-300 [print-color-adjust:exact] motion-reduce:transition-none forced-colors:border-[CanvasText]",
                    isSmall ? "size-5 [&_svg]:size-3" : "size-6 [&_svg]:size-3.5",
                    markColors[isReached ? color : "ahead"],
                  )}
                >
                  {isReached ? <CheckIcon /> : iconOf(goal)}
                </span>
                {row && (
                  <span
                    aria-hidden="true"
                    data-slot="free-shipping-meter-name"
                    data-side={row}
                    style={{
                      marginInlineStart: `clamp(0px, calc(${place * 100}% - 2.5rem), calc(100% - 5rem))`,
                    }}
                    className={cn(
                      "w-20 min-w-0 text-xs leading-4 wrap-break-word",
                      place > 0.875 ? "text-end" : place < 0.125 ? "text-start" : "text-center",
                      row === "above" ? "row-start-1 self-end pb-1" : "row-start-3 pt-1",
                      // On a narrow line there is room for one: the next, or the last when all are reached.
                      index !== Math.min(count, goals.length - 1) && "@max-xs:hidden",
                    )}
                  >
                    <span data-slot="free-shipping-meter-label" className="block text-foreground">
                      <bdi>{capital(label)}</bdi>
                    </span>
                    <span
                      data-slot="free-shipping-meter-at"
                      className="block text-muted-foreground tabular-nums"
                    >
                      <bdi suppressHydrationWarning>{write(at)}</bdi>
                    </span>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    );

    return (
      <div
        ref={ref}
        data-slot="free-shipping-meter"
        data-variant={variant}
        data-size={size}
        data-reached={next ? undefined : ""}
        className={cn(
          // Out of sight it still has to say that the goal is reached.
          isHidden
            ? "absolute size-0 overflow-hidden"
            : "relative flex w-full min-w-0 flex-col gap-2 @container",
          isSmall ? "text-[0.8125rem] leading-5" : "text-sm leading-5",
          className,
        )}
        {...props}
      >
        {!isHidden && message}
        {!isHidden && hasLine && (isSteps ? steps : line)}
        {region}
      </div>
    );
  },
);

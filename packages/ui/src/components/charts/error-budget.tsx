"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef } from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";

import { budgetPoints, type ErrorBudgetOptions, errorBudget } from "../../lib/error-budget-math.js";
import { limitText } from "../../lib/limit-text.js";
import { Meter } from "../ui/meter.js";
import type { ChartFigureProps } from "./chart-figure.js";
import { ChartFrame, ChartPlot } from "./chart-frame.js";
import { ChartLines } from "./chart-lines.js";

export interface ErrorBudgetLabels {
  left: string;
  even: string;
  time: string;
  /** The unit stands with what is allowed. */
  used: (share: string, count: string, allowed: string) => string;
  goneAt: (date: string) => string;
  wasGone: (date: string) => string;
  lasts: string;
  lasted: string;
  early: string;
  /** Said when more than a hundredth of the time so far has no measurement. */
  unmeasured: (share: string) => string;
  over: (amount: string) => string;
  none: string;
  burn: (hours: string, rate: string) => string;
  fast: string;
  /** Stands at the line where the budget is used up. */
  mark: string;
  /** The number, and as it is written in the reader's language. */
  requests: (count: number, written: string) => string;
}

export interface ErrorBudgetOwnProps
  extends Omit<ChartFigureProps, "animate" | "format">,
    ErrorBudgetOptions {
  /** The other words. Default English. */
  labels?: Partial<ErrorBudgetLabels> | undefined;
}

export type ErrorBudgetProps = ErrorBudgetOwnProps &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

const slot = "error-budget";
// The frame keeps its plot to the figure's height: here each gets the room it needs instead.
const grows =
  "[&_[data-slot=error-budget-stage]]:basis-auto! [&_[data-slot=error-budget-stage-grid]]:grid-rows-[auto_auto]";
const plots = {
  sm: "[&_[data-slot=error-budget-view]]:h-28",
  md: "[&_[data-slot=error-budget-view]]:h-48",
  lg: "[&_[data-slot=error-budget-view]]:h-72",
} as const;
const words: ErrorBudgetLabels = {
  left: "Budget left",
  even: "Even pace",
  time: "Time",
  used: (share, count, allowed) => `${share} used: ${count} of ${allowed}`,
  goneAt: (date) => `gone by ${date} at the pace so far`,
  wasGone: (date) => `used up by ${date}`,
  lasts: "lasts the window at the pace so far",
  lasted: "lasted the window",
  early: "too early to tell how fast it goes",
  unmeasured: (share) => `${share} of the time not measured`,
  over: (amount) => `over by ${amount}`,
  none: "No failure is allowed",
  burn: (hours, rate) => `Last ${hours}: ${rate} times the even pace`,
  fast: "Burning fast",
  mark: "Used up",
  requests: (count, written) => (count === 1 ? "1 request" : `${written} requests`),
};
const DAY = 86_400_000;

/** How much failure a month allows, how much is used, how fast it goes, and when it will be gone. */
export const ErrorBudget = forwardRef<HTMLElement, ErrorBudgetProps>(function ErrorBudget(
  {
    target,
    window,
    points,
    now,
    unit = "minutes",
    burn,
    timeZone = "UTC",
    labels: givenLabels,
    locale: given,
    indexLabel,
    summary = false,
    size = "md",
    className,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(given);
  const labels = { ...words, ...givenLabels };
  const options = { target, window, points, now, unit, burn, timeZone };
  const budget = errorBudget(options);
  const { start, end, until, within } = budgetPoints(options);

  // 99.99 % of a month is 4.32 minutes. Half a request is worth a word only where there are few.
  const digits = {
    maximumFractionDigits: budget.allowed < 10 ? 2 : unit === "requests" ? 0 : 1,
  };
  const count = new Intl.NumberFormat(locale, digits);
  const minutes = new Intl.NumberFormat(locale, { style: "unit", unit: "minute", ...digits });
  const hours = new Intl.NumberFormat(locale, { style: "unit", unit: "hour" });
  const rates = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  const date = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    // One day may hold all of it.
    ...(end - start <= 3 * DAY ? { hour: "numeric", minute: "2-digit" } : {}),
    timeZone,
  });
  const { allowed, used } = budget;
  const amount = (n: number, ...limits: number[]) =>
    unit === "minutes"
      ? limitText(n, limits, minutes)
      : labels.requests(n, limitText(n, limits, count));

  const share = allowed > 0 ? used / allowed : used > 0 ? 1 : 0;
  const missing = 1 - (budget.measured ?? 1);
  const gone = used > 0 && budget.left <= 0;
  const sentence = [
    allowed > 0
      ? labels.used(
          limitText(share, [0, 1], percent),
          limitText(used, [0, allowed], count),
          amount(allowed, used),
        )
      : target >= 1
        ? labels.none
        : "",
    budget.left < 0 ? labels.over(amount(-budget.left, 0)) : "",
    budget.goneAt !== null
      ? (gone ? labels.wasGone : labels.goneAt)(date.format(budget.goneAt))
      : budget.early
        ? labels.early
        : allowed > 0
          ? until < end
            ? labels.lasts
            : labels.lasted
          : "",
    missing > 0.01 ? labels.unmeasured(limitText(missing, [1], percent)) : "",
  ]
    .filter(Boolean)
    .join(", ");
  // Where nobody can tell a rate there is no line for it.
  const burns = budget.burn.flatMap(({ over, rate, warn }) =>
    rate === null ? [] : [{ over, rate, warn }],
  );

  // The share that is left after each point, and the even pace from all of it to none.
  const even = (at: number) => (end > start ? (end - at) / (end - start) : 0);
  let spent = 0;
  const data =
    within.length === 0
      ? []
      : [
          { at: start, left: 1 as number | null, even: 1 },
          ...within.map((p) => {
            spent += p.bad;
            const left = allowed > 0 ? (allowed - spent) / allowed : spent > 0 ? 0 : 1;
            return { at: p.at, left, even: even(p.at) };
          }),
          ...((within.at(-1)?.at ?? end) < end ? [{ at: end, left: null, even: 0 }] : []),
        ];

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot={slot}
      // The words and the bar stand above the plot, so the figure grows and the plot has the height of the size.
      size={size}
      className={cn("h-auto w-full", grows, plots[size], className)}
      locale={locale}
      summary={summary}
      indexLabel={indexLabel ?? labels.time}
      data={data}
      index="at"
      indexScale="time"
      timeZone={timeZone}
      format={{ style: "percent", maximumFractionDigits: 1 }}
      series={[
        { key: "left", label: labels.left },
        { key: "even", label: labels.even, color: "var(--muted-foreground)" },
      ]}
      annotations={
        budget.goneAt === null
          ? []
          : [{ type: "line", axis: "index", at: budget.goneAt, label: labels.mark, tone: "error" }]
      }
    >
      <ChartPlot>
        <ChartLines />
      </ChartPlot>
      <div
        data-slot={`${slot}-head`}
        className="flex min-w-0 flex-col gap-2 pb-3 text-sm [grid-area:above]"
      >
        <p data-slot={`${slot}-sentence`} className="wrap-anywhere font-medium">
          <bdi suppressHydrationWarning>{sentence}</bdi>
        </p>
        {/* A picture of the sentence: a screen reader hears it once. */}
        <Meter
          aria-hidden="true"
          aria-label={props.label}
          value={Math.min(100, share * 100)}
          tone={
            gone
              ? "error"
              : budget.early
                ? "brand"
                : (budget.pace ?? 0) > 1
                  ? "warning"
                  : "success"
          }
        />
        {burns.length > 0 ? (
          <ul
            data-slot={`${slot}-burns`}
            className="flex min-w-0 flex-wrap gap-x-4 gap-y-1 text-xs"
          >
            {burns.map(({ over, rate, warn }) => (
              <li
                key={over}
                data-slot={`${slot}-burn`}
                data-warn={warn ? "" : undefined}
                className={cn(
                  "wrap-anywhere min-w-0 text-muted-foreground",
                  warn && "rounded-sm border border-destructive px-1 font-medium text-foreground",
                )}
              >
                <bdi suppressHydrationWarning>
                  {warn ? `${labels.fast}. ` : ""}
                  {labels.burn(hours.format(over), rates.format(rate))}
                </bdi>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </ChartFrame>
  );
});
